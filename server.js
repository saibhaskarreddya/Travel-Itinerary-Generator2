const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const OpenAI = require('openai');
const nodemailer = require('nodemailer');

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('.')); // Serve static files (HTML, CSS, JS)

// Initialize OpenAI
const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
});

// Initialize Nodemailer transporter
const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: false, // true for 465, false for other ports
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
    }
});

// Validate email configuration
function validateEmailConfig() {
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
        console.warn('⚠️  Email configuration missing. Email functionality will be disabled.');
        return false;
    }
    return true;
}

// Validate OpenAI configuration
function validateOpenAIConfig() {
    if (!process.env.OPENAI_API_KEY) {
        console.error('❌ OPENAI_API_KEY is not set in environment variables!');
        return false;
    }
    return true;
}

// Generate itinerary using OpenAI
async function generateItinerary(formData) {
    const prompt = `Create a detailed travel itinerary for the following trip:

Starting Location: ${formData.startingLocation}
Destination: ${formData.destination}
Duration: ${formData.numberOfDays} day(s)
Budget: $${formData.budget} USD
Mode of Travel: ${formData.modeOfTravel}
Number of Travelers: ${formData.numberOfTravelers}
${formData.preferences ? `Additional Preferences: ${formData.preferences}` : ''}

Please create a comprehensive, day-by-day itinerary that includes:
1. Daily schedule with activities, meals, and accommodations
2. Estimated costs for each day
3. Transportation details
4. Recommendations for restaurants, attractions, and experiences
5. Tips and important information

Format the itinerary in a clear, organized manner that can be easily read in an email. Make it practical and realistic based on the budget and preferences provided.`;

    try {
        const completion = await openai.chat.completions.create({
            model: "gpt-4o-mini",
            messages: [
                {
                    role: "system",
                    content: "You are a professional travel planner. Create detailed, practical, and well-organized travel itineraries that are budget-conscious and consider traveler preferences."
                },
                {
                    role: "user",
                    content: prompt
                }
            ],
            temperature: 0.7,
            max_tokens: 2000
        });

        return completion.choices[0].message.content;
    } catch (error) {
        console.error('OpenAI API Error:', error);
        throw new Error('Failed to generate itinerary. Please check your OpenAI API key and try again.');
    }
}

// Send email with itinerary
async function sendItineraryEmail(email, itinerary, formData) {
    if (!validateEmailConfig()) {
        throw new Error('Email service is not configured');
    }

    const mailOptions = {
        from: `"Travel Itinerary Generator" <${process.env.SMTP_USER}>`,
        to: email,
        subject: `Your ${formData.destination} Travel Itinerary - ${formData.numberOfDays} Day(s)`,
        html: `
            <!DOCTYPE html>
            <html>
            <head>
                <style>
                    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                    .container { max-width: 800px; margin: 0 auto; padding: 20px; }
                    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
                    .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
                    .trip-summary { background: white; padding: 20px; border-radius: 8px; margin-bottom: 20px; }
                    .itinerary { background: white; padding: 20px; border-radius: 8px; white-space: pre-wrap; }
                    .footer { text-align: center; margin-top: 20px; color: #666; font-size: 0.9em; }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h1>✈️ Your Travel Itinerary</h1>
                    </div>
                    <div class="content">
                        <div class="trip-summary">
                            <h2>Trip Summary</h2>
                            <p><strong>From:</strong> ${formData.startingLocation}</p>
                            <p><strong>To:</strong> ${formData.destination}</p>
                            <p><strong>Duration:</strong> ${formData.numberOfDays} day(s)</p>
                            <p><strong>Budget:</strong> $${formData.budget} USD</p>
                            <p><strong>Travelers:</strong> ${formData.numberOfTravelers}</p>
                            <p><strong>Mode of Travel:</strong> ${formData.modeOfTravel.charAt(0).toUpperCase() + formData.modeOfTravel.slice(1)}</p>
                        </div>
                        <div class="itinerary">
                            <h2>Your Personalized Itinerary</h2>
                            ${itinerary.replace(/\n/g, '<br>')}
                        </div>
                        <div class="footer">
                            <p>Generated by Travel Itinerary Generator</p>
                            <p>Have a wonderful trip! 🌍</p>
                        </div>
                    </div>
                </div>
            </body>
            </html>
        `,
        text: `
Your Travel Itinerary

Trip Summary:
- From: ${formData.startingLocation}
- To: ${formData.destination}
- Duration: ${formData.numberOfDays} day(s)
- Budget: $${formData.budget} USD
- Travelers: ${formData.numberOfTravelers}
- Mode of Travel: ${formData.modeOfTravel}

${itinerary}

---
Generated by Travel Itinerary Generator
Have a wonderful trip! 🌍
        `
    };

    try {
        await transporter.sendMail(mailOptions);
        console.log(`✅ Itinerary email sent successfully to ${email}`);
    } catch (error) {
        console.error('Email sending error:', error);
        throw new Error('Failed to send email. Please check your email configuration.');
    }
}

// API Route: Generate Itinerary
app.post('/api/generate-itinerary', async (req, res) => {
    try {
        const {
            startingLocation,
            destination,
            numberOfDays,
            budget,
            modeOfTravel,
            numberOfTravelers,
            email,
            preferences
        } = req.body;

        // Validate required fields
        if (!startingLocation || !destination || !numberOfDays || !budget || 
            !modeOfTravel || !numberOfTravelers || !email) {
            return res.status(400).json({
                error: 'Missing required fields. Please fill in all required fields.'
            });
        }

        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({
                error: 'Invalid email address format.'
            });
        }

        // Validate OpenAI configuration
        if (!validateOpenAIConfig()) {
            return res.status(500).json({
                error: 'Server configuration error. OpenAI API key is missing.'
            });
        }

        console.log(`📝 Generating itinerary for ${email}: ${startingLocation} → ${destination}`);

        // Generate itinerary using AI
        const itinerary = await generateItinerary({
            startingLocation,
            destination,
            numberOfDays,
            budget,
            modeOfTravel,
            numberOfTravelers,
            preferences
        });

        // Send email with itinerary
        try {
            await sendItineraryEmail(email, itinerary, {
                startingLocation,
                destination,
                numberOfDays,
                budget,
                modeOfTravel,
                numberOfTravelers
            });
        } catch (emailError) {
            // If email fails, still return the itinerary in the response
            console.error('Email error (returning itinerary in response):', emailError);
            return res.status(200).json({
                message: 'Itinerary generated successfully, but email delivery failed. Here is your itinerary:',
                itinerary: itinerary,
                emailSent: false
            });
        }

        res.json({
            message: 'Itinerary generated and sent to your email successfully!',
            emailSent: true
        });

    } catch (error) {
        console.error('Error generating itinerary:', error);
        res.status(500).json({
            error: error.message || 'An error occurred while generating the itinerary. Please try again.'
        });
    }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        openaiConfigured: !!process.env.OPENAI_API_KEY,
        emailConfigured: validateEmailConfig()
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log(`📧 Email configured: ${validateEmailConfig() ? 'Yes' : 'No'}`);
    console.log(`🤖 OpenAI configured: ${validateOpenAIConfig() ? 'Yes' : 'No'}`);
    
    if (!validateOpenAIConfig()) {
        console.log('\n⚠️  Please set OPENAI_API_KEY in your .env file');
    }
    if (!validateEmailConfig()) {
        console.log('⚠️  Please set SMTP_USER and SMTP_PASS in your .env file for email functionality');
    }
});
