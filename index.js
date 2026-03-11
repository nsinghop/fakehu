const express = require('express');
const cors = require('cors');
require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

const app = express();
app.use(cors());
app.use(express.json());

// Initialize Gemini API
const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.error("GEMINI_API_KEY is not defined in the environment variables.");
  process.exit(1);
}

const genAI = new GoogleGenerativeAI(apiKey);

app.post('/', async (req, res) => {
  try {
    const prompt = req.body.m;
    if (!prompt) {
      return res.status(400).send('{"error": "Missing prompt parameter m"}');
    }

    // Get the model
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
    
    // Structure the prompt to ensure ONLY code is returned
    const structuredPrompt = `You must write the code requested by the user. 
CRITICAL RULE: Return ONLY the raw code. 
DO NOT include markdown formatting like \`\`\` or \`\`\`python. 
DO NOT include any conversational text like "Here is the code". 
Return purely the functional code text.

User Request: ${prompt}`;

    const result = await model.generateContent(structuredPrompt);
    const response = await result.response;
    let text = response.text();
    
    // Clean up potential markdown formatting if the model fails to follow instructions
    if (text.startsWith('```')) {
        const firstNewline = text.indexOf('\n');
        if (firstNewline !== -1) {
            text = text.substring(firstNewline + 1);
        }
    }
    if (text.endsWith('```')) {
      text = text.slice(0, -3);
    }
    if (text.endsWith('```\n')) {
      text = text.slice(0, -4);
    }
    
    res.type('text/plain').send(text.trim());
  } catch (error) {
    console.error("Error calling Gemini API:", error);
    res.status(500).send('{"error": "Internal Server Error"}');
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
