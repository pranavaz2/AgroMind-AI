import sys
import os
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE

def create_deck():
    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    blank_layout = prs.slide_layouts[6]

    # Colors
    BG_COLOR = RGBColor(3, 11, 7)       # #030B07
    CARD_BG = RGBColor(15, 30, 20)      # #0F1E14
    CARD_BORDER = RGBColor(22, 101, 52) # #166534
    ACCENT = RGBColor(34, 197, 94)      # #22C55E
    TEXT_WHITE = RGBColor(248, 250, 252) # #F8FAFC
    TEXT_MUTED = RGBColor(148, 163, 184) # #94A3B8
    SUBACCENT = RGBColor(16, 185, 129)  # #10B981

    def set_background(slide):
        background = slide.background
        fill = background.fill
        fill.solid()
        fill.fore_color.rgb = BG_COLOR

    def add_header(slide, title_text, category_text="AGROMIND AI — SATCARD APPLICATION"):
        cat_box = slide.shapes.add_textbox(Inches(0.8), Inches(0.4), Inches(11.7), Inches(0.4))
        tf_cat = cat_box.text_frame
        tf_cat.word_wrap = True
        tf_cat.margin_left = tf_cat.margin_top = tf_cat.margin_right = tf_cat.margin_bottom = 0
        p_cat = tf_cat.paragraphs[0]
        p_cat.text = category_text.upper()
        p_cat.font.size = Pt(11)
        p_cat.font.bold = True
        p_cat.font.color.rgb = ACCENT

        title_box = slide.shapes.add_textbox(Inches(0.8), Inches(0.75), Inches(11.7), Inches(0.7))
        tf_title = title_box.text_frame
        tf_title.word_wrap = True
        tf_title.margin_left = tf_title.margin_top = tf_title.margin_right = tf_title.margin_bottom = 0
        p_title = tf_title.paragraphs[0]
        p_title.text = title_text
        p_title.font.size = Pt(26)
        p_title.font.bold = True
        p_title.font.color.rgb = TEXT_WHITE

    def add_card(slide, left, top, width, height, bg_color=CARD_BG, border_color=CARD_BORDER):
        shape = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, left, top, width, height)
        shape.fill.solid()
        shape.fill.fore_color.rgb = bg_color
        shape.line.color.rgb = border_color
        shape.line.width = Pt(1.5)
        return shape

    # ==========================================
    # SLIDE 1: TITLE SLIDE
    # ==========================================
    slide1 = prs.slides.add_slide(blank_layout)
    set_background(slide1)

    add_card(slide1, Inches(0.8), Inches(1.2), Inches(11.733), Inches(5.1))

    t_box = slide1.shapes.add_textbox(Inches(1.2), Inches(1.6), Inches(10.9), Inches(1.5))
    tf = t_box.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.text = "AgroMind AI"
    p.font.size = Pt(46)
    p.font.bold = True
    p.font.color.rgb = ACCENT

    p2 = tf.add_paragraph()
    p2.text = "Cloud-First AI Crop Disease Diagnostics & Smart Farming Intelligence"
    p2.font.size = Pt(22)
    p2.font.color.rgb = TEXT_WHITE
    p2.space_before = Pt(10)

    info_box = slide1.shapes.add_textbox(Inches(1.2), Inches(3.4), Inches(10.9), Inches(1.8))
    tf_info = info_box.text_frame
    tf_info.word_wrap = True
    
    p3 = tf_info.paragraphs[0]
    p3.text = "Applying For: AI Engineering Intern | SATCARD, IIT Palakkad"
    p3.font.size = Pt(16)
    p3.font.bold = True
    p3.font.color.rgb = ACCENT

    p4 = tf_info.add_paragraph()
    p4.text = "Candidate: Pranav A  •  B.Tech Computer Science Engineering  •  August 2026"
    p4.font.size = Pt(15)
    p4.font.color.rgb = TEXT_WHITE
    p4.space_before = Pt(8)

    badges = ["🧠 Cloud AI Pipeline", "⚡ Lightweight Mobile App", "🌐 Scalable Architecture", "🌿 Smart Agriculture"]
    badge_left = 1.2
    for b in badges:
        badge_card = add_card(slide1, Inches(badge_left), Inches(5.0), Inches(2.6), Inches(0.65), bg_color=RGBColor(8, 32, 18), border_color=ACCENT)
        tf_b = badge_card.text_frame
        tf_b.word_wrap = True
        p_b = tf_b.paragraphs[0]
        p_b.text = b
        p_b.font.size = Pt(12)
        p_b.font.bold = True
        p_b.font.color.rgb = TEXT_WHITE
        p_b.alignment = PP_ALIGN.CENTER
        badge_left += 2.8

    # ==========================================
    # SLIDE 2: THE PROBLEM WE SOLVE
    # ==========================================
    slide2 = prs.slides.add_slide(blank_layout)
    set_background(slide2)
    add_header(slide2, "The Problem We Solve")

    c1 = add_card(slide2, Inches(0.8), Inches(1.6), Inches(3.64), Inches(2.2))
    tf1 = c1.text_frame
    tf1.word_wrap = True
    p = tf1.paragraphs[0]
    p.text = "40%"
    p.font.size = Pt(44)
    p.font.bold = True
    p.font.color.rgb = ACCENT
    p2 = tf1.add_paragraph()
    p2.text = "Annual Crop Loss"
    p2.font.size = Pt(16)
    p2.font.bold = True
    p2.font.color.rgb = TEXT_WHITE
    p3 = tf1.add_paragraph()
    p3.text = "Global agricultural yield lost to unmanaged crop diseases & pests annually."
    p3.font.size = Pt(12)
    p3.font.color.rgb = TEXT_MUTED

    c2 = add_card(slide2, Inches(4.84), Inches(1.6), Inches(3.64), Inches(2.2))
    tf2 = c2.text_frame
    tf2.word_wrap = True
    p = tf2.paragraphs[0]
    p.text = "Days–Weeks"
    p.font.size = Pt(40)
    p.font.bold = True
    p.font.color.rgb = ACCENT
    p2 = tf2.add_paragraph()
    p2.text = "Diagnosis Delay"
    p2.font.size = Pt(16)
    p2.font.bold = True
    p2.font.color.rgb = TEXT_WHITE
    p3 = tf2.add_paragraph()
    p3.text = "Rural farmers lack physical agronomists; delayed treatment destroys crops."
    p3.font.size = Pt(12)
    p3.font.color.rgb = TEXT_MUTED

    c3 = add_card(slide2, Inches(8.88), Inches(1.6), Inches(3.64), Inches(2.2))
    tf3 = c3.text_frame
    tf3.word_wrap = True
    p = tf3.paragraphs[0]
    p.text = "500M+"
    p.font.size = Pt(44)
    p.font.bold = True
    p.font.color.rgb = ACCENT
    p2 = tf3.add_paragraph()
    p2.text = "Smallholder Farmers"
    p2.font.size = Pt(16)
    p2.font.bold = True
    p2.font.color.rgb = TEXT_WHITE
    p3 = tf3.add_paragraph()
    p3.text = "Face steep language barriers (Malayalam, Hindi, Tamil) accessing modern tools."
    p3.font.size = Pt(12)
    p3.font.color.rgb = TEXT_MUTED

    c_bot = add_card(slide2, Inches(0.8), Inches(4.1), Inches(11.733), Inches(2.6))
    tf_bot = c_bot.text_frame
    tf_bot.word_wrap = True
    p = tf_bot.paragraphs[0]
    p.text = "Key Challenges in Current Mobile AI Solutions:"
    p.font.size = Pt(18)
    p.font.bold = True
    p.font.color.rgb = ACCENT
    
    bullets = [
        "❌ App Size Bloat: Storing heavy multi-disease models locally bloats app size (>500MB), making it unusable for farmers.",
        "❌ Limited Dataset Scale: Offline-only models cannot expand to thousands of emerging crop disease classes.",
        "❌ Language Barriers: Generic English apps exclude local smallholder farming communities.",
        "❌ Lack of Actionable Care: Existing tools report disease names without organic/chemical treatment plans or weather advice."
    ]
    for b in bullets:
        p = tf_bot.add_paragraph()
        p.text = b
        p.font.size = Pt(14)
        p.font.color.rgb = TEXT_WHITE
        p.space_before = Pt(6)

    # ==========================================
    # SLIDE 3: SOLUTION OVERVIEW
    # ==========================================
    slide3 = prs.slides.add_slide(blank_layout)
    set_background(slide3)
    add_header(slide3, "AgroMind AI — Solution Overview")

    features = [
        ("📸 Cloud AI Crop Scan", "Camera → Cloud FastAPI AI model returns precision diagnosis in <3s."),
        ("⚡ Cloud-First Architecture", "High-capacity server AI keeps mobile app light (<30MB) while scaling to massive datasets."),
        ("💊 Comprehensive Care", "Generates structured Organic & Chemical treatment plans instantly."),
        ("🌤️ Weather Intelligence", "Integrates live farm weather for micro-climate risk advisories."),
        ("🎙️ Multilingual Voice Chat", "Voice & text AI farming assistant in 4 Indian languages (EN, ML, HI, TA)."),
        ("📱 Edge Model Backup", "Compact TFLite fallback for basic crop scans when connectivity drops.")
    ]

    coords = [
        (0.8, 1.6), (4.84, 1.6), (8.88, 1.6),
        (0.8, 4.3), (4.84, 4.3), (8.88, 4.3)
    ]

    for (title, desc), (x, y) in zip(features, coords):
        card = add_card(slide3, Inches(x), Inches(y), Inches(3.64), Inches(2.4))
        tf = card.text_frame
        tf.word_wrap = True
        p = tf.paragraphs[0]
        p.text = title
        p.font.size = Pt(17)
        p.font.bold = True
        p.font.color.rgb = ACCENT
        p2 = tf.add_paragraph()
        p2.text = desc
        p2.font.size = Pt(13)
        p2.font.color.rgb = TEXT_WHITE
        p2.space_before = Pt(8)

    # ==========================================
    # SLIDE 4: FULL-STACK 3-TIER ARCHITECTURE
    # ==========================================
    slide4 = prs.slides.add_slide(blank_layout)
    set_background(slide4)
    add_header(slide4, "Full-Stack 3-Tier System Architecture")

    tiers = [
        ("TIER 1: MOBILE APP (React Native / Expo)", ACCENT, [
            "• Lightweight React Native 0.76+ & Expo SDK 53 (<30MB footprint)",
            "• Camera capture & SecureStore JWT Authentication",
            "• Compact edge TFLite backup + background syncQueue",
            "• Optimized asset delivery for minimal storage usage"
        ]),
        ("TIER 2: BACKEND SERVER (Node.js / Express)", SUBACCENT, [
            "• Express REST API Gateway",
            "• JWT Token Verification & Auth Control",
            "• Cloudinary CDN integration for high-res leaf image hosting",
            "• Asynchronous forwarding to Python AI Service"
        ]),
        ("TIER 3: AI SERVICE (Python FastAPI & TensorFlow)", ACCENT, [
            "• FastAPI High-performance Async Service for heavy CNN models",
            "• Scalable multi-crop disease classification pipeline",
            "• PostgreSQL (Neon Serverless) for persistent scan archives",
            "• Google Gemini AI integration for voice & text farming assistant"
        ])
    ]

    top_y = 1.6
    for title, color, pts in tiers:
        card = add_card(slide4, Inches(0.8), Inches(top_y), Inches(11.733), Inches(1.65))
        tf = card.text_frame
        tf.word_wrap = True
        p = tf.paragraphs[0]
        p.text = title
        p.font.size = Pt(16)
        p.font.bold = True
        p.font.color.rgb = color
        
        for pt in pts:
            p2 = tf.add_paragraph()
            p2.text = pt
            p2.font.size = Pt(13)
            p2.font.color.rgb = TEXT_WHITE
            p2.space_before = Pt(2)
        top_y += 1.85

    # ==========================================
    # SLIDE 5: AI & MACHINE LEARNING PIPELINE
    # ==========================================
    slide5 = prs.slides.add_slide(blank_layout)
    set_background(slide5)
    add_header(slide5, "AI & Machine Learning Pipeline")

    c_left = add_card(slide5, Inches(0.8), Inches(1.6), Inches(5.6), Inches(5.1))
    tf_l = c_left.text_frame
    tf_l.word_wrap = True
    p = tf_l.paragraphs[0]
    p.text = "Cloud Model Specifications & Data"
    p.font.size = Pt(18)
    p.font.bold = True
    p.font.color.rgb = ACCENT

    specs = [
        ("Architecture:", "Cloud-First Deep CNN Classification"),
        ("Frameworks:", "TensorFlow 2.x & Python FastAPI"),
        ("Input Spec:", "224 × 224 × 3 RGB Float32 [0, 1]"),
        ("Output Spec:", "Softmax probabilities & Top-5 ranking"),
        ("Dataset:", "PlantVillage (50,000+ images, expanding)"),
        ("App Optimization:", "Cloud-hosted models avoid mobile binary bloat"),
        ("Classes:", "30+ Disease Categories across major crop species")
    ]
    for k, v in specs:
        p = tf_l.add_paragraph()
        p.text = f"{k} {v}"
        p.font.size = Pt(13)
        p.font.color.rgb = TEXT_WHITE
        p.space_before = Pt(8)

    c_right = add_card(slide5, Inches(6.8), Inches(1.6), Inches(5.733), Inches(5.1))
    tf_r = c_right.text_frame
    tf_r.word_wrap = True
    p = tf_r.paragraphs[0]
    p.text = "Inference & Execution Flow"
    p.font.size = Pt(18)
    p.font.bold = True
    p.font.color.rgb = ACCENT

    steps = [
        "1. Capture Leaf Photo (Validation & focus check)",
        "2. Image Upload via multipart/form-data to Express Gateway",
        "3. Cloudinary CDN stores image & returns web URL",
        "4. FastAPI AI Service receives image & runs TensorFlow CNN",
        "5. Softmax evaluation yields crop, disease & confidence %",
        "6. Treatment Engine generates organic & chemical care plans",
        "7. Response JSON delivered to mobile app in < 3 seconds",
        "8. Edge TFLite fallback active if server is unreachable"
    ]
    for step in steps:
        p = tf_r.add_paragraph()
        p.text = step
        p.font.size = Pt(13)
        p.font.color.rgb = TEXT_WHITE
        p.space_before = Pt(6)

    # ==========================================
    # SLIDE 6: CLOUD-FIRST HYBRID ENGINE & APP SIZE OPTIMIZATION
    # ==========================================
    slide6 = prs.slides.add_slide(blank_layout)
    set_background(slide6)
    add_header(slide6, "Cloud-First AI Strategy & App Size Optimization")

    c_cloud = add_card(slide6, Inches(0.8), Inches(1.6), Inches(5.6), Inches(3.6))
    tf_c = c_cloud.text_frame
    tf_c.word_wrap = True
    p = tf_c.paragraphs[0]
    p.text = "☁️ PRIMARY: CLOUD AI SERVICE"
    p.font.size = Pt(18)
    p.font.bold = True
    p.font.color.rgb = ACCENT
    
    pts_cloud = [
        "🚀 Scalable Models: High-parameter CNNs without app bloat",
        "📚 Unlimited Datasets: Expands to thousands of new diseases",
        "⚡ Fast Inference: Sub-3 second response via FastAPI + GPU",
        "☁️ Cloudinary CDN & PostgreSQL scan history tracking",
        "🔄 Instant Updates: Model updates require zero app reinstalls"
    ]
    for pt in pts_cloud:
        p = tf_c.add_paragraph()
        p.text = pt
        p.font.size = Pt(13)
        p.font.color.rgb = TEXT_WHITE
        p.space_before = Pt(8)

    c_dev = add_card(slide6, Inches(6.8), Inches(1.6), Inches(5.733), Inches(3.6))
    tf_d = c_dev.text_frame
    tf_d.word_wrap = True
    p = tf_d.paragraphs[0]
    p.text = "📱 SECONDARY: LIGHTWEIGHT EDGE MODEL"
    p.font.size = Pt(18)
    p.font.bold = True
    p.font.color.rgb = SUBACCENT

    pts_dev = [
        "📦 Compact TFLite Model: Bundled for offline emergency fallback",
        "🎯 Core Disease Coverage: Classifies top major crop issues locally",
        "🛡️ Zero Network Interruption: Basic scans work anywhere",
        "🔄 syncQueueService: Queues offline scans for server sync",
        "💡 Optimized Footprint: Keeps APK size small for budget phones"
    ]
    for pt in pts_dev:
        p = tf_d.add_paragraph()
        p.text = pt
        p.font.size = Pt(13)
        p.font.color.rgb = TEXT_WHITE
        p.space_before = Pt(8)

    c_q = add_card(slide6, Inches(0.8), Inches(5.4), Inches(11.733), Inches(1.3))
    tf_q = c_q.text_frame
    tf_q.word_wrap = True
    p = tf_q.paragraphs[0]
    p.text = "💡 Why Cloud-First is Essential for Scalable AgriTech"
    p.font.size = Pt(16)
    p.font.bold = True
    p.font.color.rgb = ACCENT
    p2 = tf_q.add_paragraph()
    p2.text = "Embedding full multi-crop disease datasets locally increases mobile app binary size exponentially (>500MB). AgroMind AI's cloud-first design keeps the mobile app under 30MB, enabling seamless distribution to budget smartphones while expanding dataset scale on the server."
    p2.font.size = Pt(13)
    p2.font.color.rgb = TEXT_WHITE
    p2.space_before = Pt(4)

    # ==========================================
    # SLIDE 7: APP SCREENS FEATURE MAP
    # ==========================================
    slide7 = prs.slides.add_slide(blank_layout)
    set_background(slide7)
    add_header(slide7, "Application Feature Map — 8 Key Screens")

    screens = [
        ("🏠 HomeScreen", "Personalized greeting, Today's Farm Advice, live farm weather, pending reminders & recent scan activity."),
        ("📷 ScanScreen", "Camera & gallery image picker, image validation, upload progress bar, cloud/edge selector."),
        ("📊 ResultScreen", "Disease diagnosis, severity badge, organic & chemical care plans, progression timeline & recovery estimation."),
        ("🤖 AssistantScreen", "Multilingual voice & text farming assistant with Gemini AI backend, quick prompts & audio TTS playback."),
        ("🎙️ HandsFreeScreen", "Screenless voice loop (Listen 7s → Think → Speak response) designed for active field operation."),
        ("💬 CommunityScreen", "Farmer forum for sharing crop issues, asking questions, liking posts, and filter by crop/topic."),
        ("📚 HistoryScreen", "Full scan history with search by crop/disease name, disease filtering, and deletion option."),
        ("👤 ProfileScreen", "Scan statistics (total/healthy/issues), member details, language switcher (4 languages) & app settings.")
    ]

    coords_s7 = [
        (0.8, 1.6), (6.8, 1.6),
        (0.8, 3.0), (6.8, 3.0),
        (0.8, 4.4), (6.8, 4.4),
        (0.8, 5.8), (6.8, 5.8)
    ]

    for (title, desc), (x, y) in zip(screens, coords_s7):
        card = add_card(slide7, Inches(x), Inches(y), Inches(5.733), Inches(1.25))
        tf = card.text_frame
        tf.word_wrap = True
        p = tf.paragraphs[0]
        p.text = title
        p.font.size = Pt(15)
        p.font.bold = True
        p.font.color.rgb = ACCENT
        p2 = tf.add_paragraph()
        p2.text = desc
        p2.font.size = Pt(12)
        p2.font.color.rgb = TEXT_WHITE
        p2.space_before = Pt(2)

    # ==========================================
    # SLIDE 8: TECHNOLOGY STACK
    # ==========================================
    slide8 = prs.slides.add_slide(blank_layout)
    set_background(slide8)
    add_header(slide8, "Complete Technology Stack")

    stacks = [
        ("MOBILE FRONTEND", ACCENT, [
            "React Native 0.76+ & Expo SDK 53 (<30MB)",
            "React Navigation 7 (Stack, Tabs, Drawer)",
            "react-native-tflite (Edge backup AI)",
            "Expo Camera, Audio, Speech, SecureStore",
            "Axios HTTP Client with Interceptors"
        ]),
        ("BACKEND API", SUBACCENT, [
            "Node.js & Express REST Server",
            "JWT Authentication (Bearer Tokens)",
            "Cloudinary Image Hosting CDN",
            "Render Cloud Server Deployment",
            "Modular Service Controller Design"
        ]),
        ("AI SERVICE", ACCENT, [
            "Python 3.11 & FastAPI Framework",
            "TensorFlow 2.x & TensorFlow Lite",
            "PIL / Pillow & NumPy Image Processing",
            "PostgreSQL (Neon Serverless DB)",
            "Google Gemini AI API Integration"
        ]),
        ("INFRASTRUCTURE", SUBACCENT, [
            "Expo EAS Cloud Build Service",
            "OpenWeatherMap Live Weather API",
            "Git & GitHub Version Control",
            "Multilingual i18n Localization Engine",
            "Offline Persistent Queue Architecture"
        ])
    ]

    coords_s8 = [
        (0.8, 1.6), (6.8, 1.6),
        (0.8, 4.4), (6.8, 4.4)
    ]

    for (title, color, pts), (x, y) in zip(stacks, coords_s8):
        card = add_card(slide8, Inches(x), Inches(y), Inches(5.733), Inches(2.6))
        tf = card.text_frame
        tf.word_wrap = True
        p = tf.paragraphs[0]
        p.text = title
        p.font.size = Pt(17)
        p.font.bold = True
        p.font.color.rgb = color
        
        for pt in pts:
            p2 = tf.add_paragraph()
            p2.text = f"• {pt}"
            p2.font.size = Pt(13)
            p2.font.color.rgb = TEXT_WHITE
            p2.space_before = Pt(4)

    # ==========================================
    # SLIDE 9: SATCARD ALIGNMENT & FUTURE SCOPE
    # ==========================================
    slide9 = prs.slides.add_slide(blank_layout)
    set_background(slide9)
    add_header(slide9, "SATCARD IIT Palakkad Alignment & Future Scope")

    c_align = add_card(slide9, Inches(0.8), Inches(1.6), Inches(5.6), Inches(5.1))
    tf_a = c_align.text_frame
    tf_a.word_wrap = True
    p = tf_a.paragraphs[0]
    p.text = "SATCARD JD Requirement Alignment"
    p.font.size = Pt(18)
    p.font.bold = True
    p.font.color.rgb = ACCENT

    aligns = [
        ("AI/Deep Learning for Agriculture:", "CNN model for 30+ crop diseases ✅"),
        ("Computer Vision Pipelines:", "Capture → preprocess → infer → action ✅"),
        ("Plant & Disease Identification:", "Multi-species crop classification ✅"),
        ("Dataset Management:", "PlantVillage pipeline & preprocessing ✅"),
        ("Cloud & Edge AI Strategy:", "FastAPI Cloud AI + Edge TFLite fallback ✅"),
        ("Python & TensorFlow Systems:", "FastAPI + TensorFlow backend API ✅"),
        ("Technical Documentation:", "Full JSDoc for 18 service modules ✅")
    ]
    for req, impl in aligns:
        p = tf_a.add_paragraph()
        p.text = f"• {req}\n  → {impl}"
        p.font.size = Pt(12)
        p.font.color.rgb = TEXT_WHITE
        p.space_before = Pt(4)

    c_scope = add_card(slide9, Inches(6.8), Inches(1.6), Inches(5.733), Inches(5.1))
    tf_sc = c_scope.text_frame
    tf_sc.word_wrap = True
    p = tf_sc.paragraphs[0]
    p.text = "Future Research Roadmap (Agri-Robotics)"
    p.font.size = Pt(18)
    p.font.bold = True
    p.font.color.rgb = SUBACCENT

    roadmap = [
        ("🎯 Real-Time Object Detection:", "Extend CNN classifier to YOLO v8/v10 for live bounding-box pest detection in video streams."),
        ("⚡ Hardware Acceleration:", "Deploy TFLite/ONNX models onto NVIDIA Jetson Nano/Orin using TensorRT acceleration."),
        ("🌐 3D RGB-D Perception:", "Integrate depth sensor data for 3D plant health metrics and spot volume calculation."),
        ("🤖 Robotic Arm Spraying:", "Interface AI inference outputs with robotic actuators for targeted, automated pesticide spraying."),
        ("🛸 Drone Field Mapping:", "Scale inference to aerial drone footage for farm-level disease outbreak mapping.")
    ]
    for title, desc in roadmap:
        p = tf_sc.add_paragraph()
        p.text = f"{title} {desc}"
        p.font.size = Pt(12)
        p.font.color.rgb = TEXT_WHITE
        p.space_before = Pt(8)

    # ==========================================
    # SLIDE 10: CLOSING & CANDIDATE DETAILS
    # ==========================================
    slide10 = prs.slides.add_slide(blank_layout)
    set_background(slide10)
    add_header(slide10, "Ready to Contribute to SATCARD, IIT Palakkad")

    c_s = add_card(slide10, Inches(0.8), Inches(1.6), Inches(5.6), Inches(5.1))
    tf_s = c_s.text_frame
    tf_s.word_wrap = True
    p = tf_s.paragraphs[0]
    p.text = "Why I am Ready for the AI Engineering Role"
    p.font.size = Pt(18)
    p.font.bold = True
    p.font.color.rgb = ACCENT

    strengths = [
        "✅ End-to-End AI Experience: Model training → FastAPI deployment → Mobile app integration.",
        "✅ Deep Computer Vision Foundations: Preprocessing, normalization, confidence evaluation.",
        "✅ Production Service Engineering: FastAPI + Node.js + PostgreSQL backend architecture.",
        "✅ Scalable Mobile Architecture: Cloud-first design avoiding app binary bloat while maintaining edge fallback.",
        "✅ Passion for Smart Agriculture: Dedicated to building technology that directly impacts Indian farming."
    ]
    for s in strengths:
        p = tf_s.add_paragraph()
        p.text = s
        p.font.size = Pt(13)
        p.font.color.rgb = TEXT_WHITE
        p.space_before = Pt(10)

    c_contact = add_card(slide10, Inches(6.8), Inches(1.6), Inches(5.733), Inches(5.1))
    tf_cnt = c_contact.text_frame
    tf_cnt.word_wrap = True
    p = tf_cnt.paragraphs[0]
    p.text = "Candidate Contact & Application Details"
    p.font.size = Pt(18)
    p.font.bold = True
    p.font.color.rgb = SUBACCENT

    details = [
        ("Candidate Name:", "Pranav A"),
        ("Degree:", "B.Tech Computer Science Engineering"),
        ("Email:", "pranavsan2@gmail.com"),
        ("GitHub:", "github.com/pranavaz2"),
        ("LinkedIn:", "linkedin.com/in/pranavaz"),
        ("Applying For:", "AI Engineering Intern"),
        ("Institution:", "SATCARD, IIT Palakkad"),
        ("Deadline:", "20 August 2026, 5:00 PM")
    ]
    for k, v in details:
        p = tf_cnt.add_paragraph()
        p.text = f"{k} {v}"
        p.font.size = Pt(13)
        p.font.color.rgb = TEXT_WHITE
        p.space_before = Pt(6)

    p_q = tf_cnt.add_paragraph()
    p_q.text = '"I built AgroMind AI with a cloud-first architecture to deliver scalable, high-precision crop diagnostics without mobile app bloat. I look forward to contributing to SATCARD\'s smart agriculture research."'
    p_q.font.size = Pt(12)
    p_q.font.italic = True
    p_q.font.color.rgb = ACCENT
    p_q.space_before = Pt(14)

    out_path = "c:\\Users\\prana\\OneDrive\\Documents\\Agromind 3.1\\AgroMind_AI_SATCARD_Presentation.pptx"
    prs.save(out_path)
    print(f"Presentation successfully created at: {out_path}")

if __name__ == '__main__':
    create_deck()
