# Travel Itinerary Generator

An AI-powered web application that generates personalized travel itineraries based on user inputs and delivers them via email.

## Features

- ✈️ **Comprehensive Form**: Collects all essential trip details including starting location, destination, duration, budget, mode of travel, number of travelers, and preferences
- 🤖 **AI-Powered Generation**: Uses OpenAI's GPT-4 to create detailed, personalized itineraries
- 📧 **Email Delivery**: Automatically sends the generated itinerary to the user's email address
- 🎨 **Modern UI**: Beautiful, responsive design with smooth animations
- ✅ **Form Validation**: Client and server-side validation for data integrity

## Prerequisites

- Node.js (v14 or higher)
- npm (Node Package Manager)
- OpenAI API key ([Get one here](https://platform.openai.com/api-keys))
- Email account with SMTP access (Gmail recommended)

## Installation

1. **Clone or download this repository**

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   
   Create a `.env` file in the root directory with the following content:
   ```env
   # OpenAI API Configuration
   OPENAI_API_KEY=your_openai_api_key_here

   # Email Configuration (Gmail example)
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=your_email@gmail.com
   SMTP_PASS=your_app_password_here

   # Server Configuration (optional)
   PORT=3000
   ```

   **For Gmail users:**
   - Enable 2-Factor Authentication on your Google account
   - Generate an App Password: [Google App Passwords](https://support.google.com/accounts/answer/185833)
   - Use the App Password as `SMTP_PASS`

   **For other email providers:**
   - Update `SMTP_HOST` and `SMTP_PORT` accordingly
   - Use your email credentials

## Usage

1. **Start the server**
   ```bash
   npm start
   ```
   
   Or for development with auto-reload:
   ```bash
   npm run dev
   ```

2. **Open your browser**
   
   Navigate to `http://localhost:3000`

3. **Fill out the form**
   - Enter your trip details (all required fields must be filled)
   - Add any additional preferences (optional)
   - Click "Generate Itinerary"

4. **Check your email**
   
   The generated itinerary will be sent to the email address you provided.

## Form Fields

### Required Fields:
- **Starting Location**: Your departure city/location
- **Destination / Location**: Your travel destination
- **Number of Days**: Duration of your trip (1-365 days)
- **Budget**: Total budget in USD
- **Mode of Travel**: Bus, Train, Flight, or Car
- **Number of Travelers**: Number of people traveling (1-50)
- **Email Address**: Where to send the itinerary

### Optional Fields:
- **Additional Preferences**: Any specific requirements, interests, dietary restrictions, etc.

## API Endpoints

### POST `/api/generate-itinerary`
Generates a travel itinerary and sends it via email.

**Request Body:**
```json
{
  "startingLocation": "New York, NY",
  "destination": "Paris, France",
  "numberOfDays": 7,
  "budget": 5000,
  "modeOfTravel": "flight",
  "numberOfTravelers": 2,
  "email": "user@example.com",
  "preferences": "Interested in museums and local cuisine"
}
```

**Response:**
```json
{
  "message": "Itinerary generated and sent to your email successfully!",
  "emailSent": true
}
```

### GET `/api/health`
Health check endpoint to verify server and configuration status.

## Project Structure

```
travel-itinerary-generator/
├── index.html          # Frontend form
├── style.css           # Styling
├── script.js           # Frontend JavaScript
├── server.js           # Backend Express server
├── package.json        # Dependencies
├── .env               # Environment variables (create this)
└── README.md          # This file
```

## Technologies Used

- **Frontend**: HTML5, CSS3, JavaScript (Vanilla)
- **Backend**: Node.js, Express.js
- **AI**: OpenAI GPT-4 API
- **Email**: Nodemailer
- **Styling**: Modern CSS with gradients and animations

## Troubleshooting

### Email not sending?
- Verify your SMTP credentials in `.env`
- For Gmail, ensure you're using an App Password, not your regular password
- Check that 2FA is enabled on your Google account
- Verify SMTP_HOST and SMTP_PORT are correct for your email provider

### OpenAI API errors?
- Verify your `OPENAI_API_KEY` is correct in `.env`
- Check your OpenAI account has available credits
- Ensure the API key has proper permissions

### Server won't start?
- Make sure all dependencies are installed: `npm install`
- Check that PORT 3000 is not already in use
- Verify Node.js version is 14 or higher: `node --version`

## License

MIT

## Contributing

Feel free to submit issues and enhancement requests!
