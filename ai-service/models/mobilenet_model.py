"""
AgroMind AI -- MobileNetV2 Transfer-Learning Model

Builds a production-quality image classifier by stacking a custom
classification "head" on top of a pre-trained MobileNetV2 body.

BEGINNER GUIDE -- WHAT IS A CNN?
----------------------------------
A Convolutional Neural Network (CNN) is a type of deep learning model
designed specifically for image data.  Instead of treating each pixel
independently, CNNs use small sliding "filters" (kernels) to detect visual
patterns:

    - Early layers learn edges, corners, textures.
    - Middle layers combine those into shapes (leaf edges, spots).
    - Deep layers recognise high-level concepts (blight patterns, leaf
      health indicators).

Training a CNN from scratch on 5,000 images is extremely hard -- you need
millions of images for the early/middle layers to learn reliable filters.
That's where transfer learning comes in.


BEGINNER GUIDE -- TRANSFER LEARNING
-------------------------------------
Instead of starting from random noise, we take a model that was already
trained on 14 million ImageNet images (MobileNetV2).  Its convolutional
layers already know what edges, textures, and shapes look like.

We then:
    1. Freeze the base model (keep all those useful filters unchanged).
    2. Add our own classification head -- a few Dense layers that learn
       to map MobileNetV2's features to our 5 disease classes.
    3. Train only the head first (fast, safe, won't damage pre-trained
       weights).
    4. Un-freeze the top ~40% of MobileNetV2 and train again with a
       tiny learning rate -- this is called fine-tuning.

Result: a model that reaches 80-95%+ accuracy on just ~5,000 images.


BEGINNER GUIDE -- WHY MobileNetV2?
------------------------------------
MobileNetV2 uses "inverted residual blocks" and "depthwise separable
convolutions" -- fancy terms that boil down to:

    - Tiny model (~3.4M parameters vs. 138M for VGG16).
    - Fast inference -- perfect for mobile devices (React Native + TFLite).
    - Excellent accuracy on transfer tasks despite its small size.

It's the ideal backbone for AgroMind because farmers will run the model
on their phones with limited compute.
"""

from __future__ import annotations

import tensorflow as tf
from tensorflow.keras import layers
from tensorflow.keras.applications import MobileNetV2


def build_mobilenetv2_model(
    num_classes: int,
    image_size: int = 224,
    dropout: float = 0.30,
    l2_reg: float = 0.001,
    weights: str = "imagenet",
) -> tf.keras.Model:
    """Build the AgroMind classifier: MobileNetV2 base + custom head.

    Architecture Overview
    ---------------------
    Input (224x224x3 RGB image, pixels in [0, 255])
        |
        v
    +-------------------------------------+
    |  Data Augmentation (train only)     |   <- Flip, Rotation, Zoom, ...
    +-------------------------------------+
        |
        v
    +-------------------------------------+
    |  Rescaling: [0, 255] -> [-1, +1]    |   <- MobileNetV2 expects this range
    +-------------------------------------+
        |
        v
    +-------------------------------------+
    |  MobileNetV2 (frozen initially)     |   <- 155 layers, 2.2M parameters
    |  Pre-trained on ImageNet            |
    +-------------------------------------+
        |
        v
    +-------------------------------------+
    |  GlobalAveragePooling2D             |   <- (7x7x1280) -> (1280)
    +-------------------------------------+
        |
        v
    +-------------------------------------+
    |  BatchNorm -> Dense(128) -> ReLU    |   <- New trainable head
    |  Dropout(0.30)                      |
    |  Dense(num_classes) -> Softmax      |   <- Final class probabilities
    +-------------------------------------+

    Args:
        num_classes: Number of output categories (5 for our dataset).
        image_size:  Width/height expected by MobileNetV2 (224).
        dropout:     Fraction of neurons to randomly drop during training.
        l2_reg:      L2 weight-decay penalty to prevent large weights.
        weights:     "imagenet" for pre-trained, "none" for random init.

    Returns:
        A compiled-ready tf.keras.Model instance.
    """

    input_shape = (image_size, image_size, 3)

    # -- 1.  INPUT LAYER --
    inputs = tf.keras.Input(shape=input_shape, name="input_image")

    # -- 2.  DATA AUGMENTATION (only active during training) --
    #
    # BEGINNER GUIDE -- DATA AUGMENTATION
    # ------------------------------------
    # We artificially create variations of our training images:
    #   - Flip them horizontally (NOT vertically -- leaves aren't upside down).
    #   - Rotate up to +/-10%.
    #   - Zoom in/out by +/-10%.
    #   - Change brightness and contrast randomly.
    #
    # WHY?  With only ~5,000 images, augmentation effectively multiplies
    # the dataset size and teaches the model to be robust to how a farmer
    # might photograph a leaf (angle, lighting, distance).
    #
    # WHY NOT VERTICAL FLIP?
    #   Plants always grow upwards.  Vertical flips teach the model that
    #   upside-down leaves are normal -- this adds confusion, not diversity.
    #
    # WHY CONSERVATIVE VALUES (0.10)?
    #   With a small dataset, aggressive augmentation (0.15-0.20) distorts
    #   images so much that disease patterns become unrecognisable.
    #   Conservative values preserve the diagnostic signal while still
    #   adding diversity.
    #
    # NOTE: We embed augmentation inside the model graph so that:
    #   a) It is auto-disabled during inference (model.predict).
    #   b) It is GPU-accelerated (no CPU bottleneck).
    #   c) The exact augmentation config is saved with the model.
    augmentation = tf.keras.Sequential([
        layers.RandomFlip("horizontal", name="aug_flip"),
        layers.RandomRotation(0.25, name="aug_rotate"),        # ±25% — real photos at any angle
        layers.RandomZoom(0.25, name="aug_zoom"),              # ±25% — close-up vs far
        layers.RandomTranslation(0.15, 0.15, name="aug_translate"),  # ±15% shift — off-center shots
        layers.RandomContrast(0.40, name="aug_contrast"),      # ±40% — harsh sun vs shade
        layers.RandomBrightness(0.50, name="aug_brightness"),  # ±50% — indoor dark vs outdoor bright
    ], name="data_augmentation")

    x = augmentation(inputs)

    # -- 3.  PREPROCESSING -- rescale pixels for MobileNetV2 --
    #
    # CRITICAL: MobileNetV2 expects pixel values in [-1, +1], not [0, 255].
    # Rescaling(scale=1/127.5, offset=-1) does:  pixel / 127.5 - 1
    #
    # Example:  0 -> -1.0,  127.5 -> 0.0,  255 -> +1.0
    #
    # WARNING: The images arriving here MUST be in [0, 255] range!
    # If they were pre-normalised to [0, 1] by the data loader, this layer
    # would compute:  0.5 / 127.5 - 1 = -0.996  (all pixels ~ -1.0)
    # That would completely destroy MobileNetV2's pretrained features.
    x = layers.Rescaling(1.0 / 127.5, offset=-1.0, name="mobilenet_preprocess")(x)

    # -- 4.  BASE MODEL -- pre-trained MobileNetV2 --
    base_model = MobileNetV2(
        input_shape=input_shape,
        include_top=False,            # remove ImageNet's 1000-class head
        weights=None if weights == "none" else weights,
    )
    base_model.trainable = False      # FREEZE -- train head only first
    base_model._name = "mobilenetv2_base"

    # training=False is CRITICAL here and during fine-tuning:
    #   MobileNetV2 has BatchNorm layers with pre-trained running mean/variance.
    #   If training=True, BN would recompute statistics from our tiny batches
    #   (32 images) instead of using the ImageNet statistics (14M images).
    #   This destroys the pretrained representations.
    x = base_model(x, training=False)

    # -- 5.  CLASSIFICATION HEAD --
    #
    # BEGINNER GUIDE -- THE CLASSIFICATION HEAD
    # -------------------------------------------
    # MobileNetV2 outputs a 7x7x1280 feature map.
    # GlobalAveragePooling2D collapses that to a 1280-length vector.
    # Then a single Dense layer learns to map those 1,280 features to
    # our 5 classes.
    #
    # WHY A SIMPLE HEAD?
    #   With only ~4,000 training images, a complex head (256 -> 128 -> 5)
    #   has too many parameters and overfits.  MobileNetV2 already extracts
    #   rich features -- we just need a thin mapper on top.
    #
    # WHY BatchNorm BEFORE Dense?
    #   Normalises the 1280-dim feature vector, stabilising gradients and
    #   speeding up convergence.  Think of it as "centering" the features.
    #
    # WHY Dropout?
    #   Forces the head to learn redundant representations by randomly
    #   disabling 30% of neurons each step.  Prevents memorisation.
    x = layers.GlobalAveragePooling2D(name="global_avg_pool")(x)

    x = layers.BatchNormalization(name="head_bn")(x)
    x = layers.Dense(
        128,
        activation="relu",
        kernel_regularizer=tf.keras.regularizers.l2(l2_reg),
        name="head_dense",
    )(x)
    x = layers.Dropout(dropout, name="head_dropout")(x)

    # -- 6.  OUTPUT LAYER -- softmax for multi-class classification --
    #
    # Softmax converts raw scores into probabilities that sum to 1.0:
    #     [2.1, 0.5, -0.3, 1.2, 0.8]  ->  [0.42, 0.08, 0.04, 0.17, 0.11]
    #     The highest probability is the model's prediction.
    outputs = layers.Dense(
        num_classes,
        activation="softmax",
        name="predictions",
    )(x)

    model = tf.keras.Model(inputs, outputs, name="agromind_mobilenetv2")

    return model


def _find_base_model(model: tf.keras.Model) -> tf.keras.Model:
    """Locate the MobileNetV2 sub-model inside the outer model by layer name.

    We avoid storing a reference as model._base_model because custom
    attributes on a Keras Model break .h5 serialization (deepcopy fails
    with 'cannot pickle module object').
    """
    for layer in model.layers:
        if hasattr(layer, 'layers') and 'mobilenetv2' in layer.name.lower():
            return layer
    raise ValueError(
        "Could not find MobileNetV2 base inside the model. "
        "Expected a sub-model layer whose name contains 'mobilenetv2'."
    )


def compile_model(
    model: tf.keras.Model,
    learning_rate: float = 5e-4,
    label_smoothing: float = 0.05,
) -> None:
    """Compile with Adam, categorical cross-entropy, and accuracy metrics.

    BEGINNER GUIDE -- LOSS FUNCTION
    --------------------------------
    Categorical Cross-Entropy measures how far the model's predicted
    probability distribution is from the "true" distribution (one-hot label).

    With label_smoothing=0.05, instead of [1, 0, 0, 0, 0] we use
    [0.96, 0.01, 0.01, 0.01, 0.01].  This prevents the model from becoming
    over-confident and helps generalisation.
    """
    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=learning_rate),
        loss=tf.keras.losses.CategoricalCrossentropy(
            label_smoothing=label_smoothing,
        ),
        metrics=[
            "accuracy",
            tf.keras.metrics.TopKCategoricalAccuracy(k=3, name="top3_accuracy"),
        ],
    )


def unfreeze_for_fine_tuning(
    model: tf.keras.Model,
    fine_tune_fraction: float = 0.40,
    fine_tune_lr: float = 1e-5,
    label_smoothing: float = 0.05,
) -> int:
    """Unfreeze the top layers of MobileNetV2 and re-compile.

    BEGINNER GUIDE -- FINE-TUNING
    ------------------------------
    After training the head, we "unfreeze" the last ~40% of MobileNetV2's
    layers and train them with a VERY small learning rate (1e-5 vs 5e-4).

    WHY only the top layers?
      - Early layers detect universal features (edges, textures) -- those
        are already great and we don't want to disturb them.
      - Top layers detect higher-level features -- we want those to adapt
        to our specific leaf disease patterns.

    WHY a tiny learning rate?
      - These layers already have good weights from ImageNet.
      - Large updates would destroy that knowledge (catastrophic forgetting).

    WHY keep BatchNorm frozen (trainable=False)?
      - MobileNetV2's BN layers have running statistics computed from 14M
        ImageNet images.  Updating them with our tiny 32-image batches would
        replace those robust statistics with noisy estimates.
      - Setting layer.trainable=False keeps mean/variance frozen while still
        allowing the layer's gamma/beta to remain as-is.

    Returns:
        The layer index from which unfreezing starts.
    """
    base_model = _find_base_model(model)
    base_model.trainable = True

    total_layers = len(base_model.layers)
    freeze_until = int(total_layers * (1.0 - fine_tune_fraction))

    for layer in base_model.layers[:freeze_until]:
        layer.trainable = False

    # CRITICAL: Keep BatchNorm layers frozen even in unfrozen region.
    # Their running mean/variance from ImageNet are far more robust than
    # what we'd compute from our tiny batches.
    for layer in base_model.layers[freeze_until:]:
        if isinstance(layer, layers.BatchNormalization):
            layer.trainable = False

    # Re-compile with tiny learning rate
    compile_model(model, learning_rate=fine_tune_lr, label_smoothing=label_smoothing)

    trainable = sum(1 for layer in base_model.layers if layer.trainable)
    frozen = total_layers - trainable
    print(f"\n[>] Fine-tuning: unfroze {trainable} layers (kept {frozen} frozen)")
    print(f"   Layers {freeze_until}-{total_layers} are now trainable")
    print(f"   BatchNorm layers kept frozen to preserve ImageNet statistics")

    return freeze_until
