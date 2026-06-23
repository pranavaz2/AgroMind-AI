const axios = require('axios');
const fs = require('fs');
const path = require('path');
const FormData = require('form-data');

async function test() {
  const imgPath = path.join(__dirname, '../ai-service/dataset/lemon/Dry Leaf/Dry_leaf00001.JPG');
  if (!fs.existsSync(imgPath)) {
    console.error("Image file not found at " + imgPath);
    return;
  }
  
  console.log("Reading image...");
  const buffer = fs.readFileSync(imgPath);
  
  const form = new FormData();
  form.append('image', buffer, {
    filename: 'Dry_leaf00001.JPG',
    contentType: 'image/jpeg'
  });
  
  console.log("Sending prediction request to http://127.0.0.1:8000/api/v1/predictions/leaf-disease...");
  try {
    const res = await axios.post('http://127.0.0.1:8000/api/v1/predictions/leaf-disease', form, {
      headers: {
        ...form.getHeaders()
      }
    });
    console.log("Prediction Response:");
    console.log(JSON.stringify(res.data, null, 2));
  } catch (err) {
    console.error("Prediction failed:", err.response ? err.response.data : err.message);
  }
}

test();
