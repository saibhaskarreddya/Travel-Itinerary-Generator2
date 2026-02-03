document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('itineraryForm');
    const submitBtn = document.getElementById('submitBtn');
    const btnText = submitBtn.querySelector('.btn-text');
    const btnLoader = submitBtn.querySelector('.btn-loader');
    const messageDiv = document.getElementById('message');
    const emailStatusDiv = document.getElementById('emailStatus');

    // Webhook URL
    const WEBHOOK_URL = "https://bhaskarreddy.app.n8n.cloud/webhook/08f13520-efbd-4787-8788-5236335ed8e2";

    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        // Show loading state
        submitBtn.disabled = true;
        btnText.style.display = 'none';
        btnLoader.style.display = 'inline-block';
        btnLoader.textContent = '⏳ Processing...';
        messageDiv.style.display = 'none';
        if (emailStatusDiv) emailStatusDiv.style.display = 'none';

        // Collect form data
        const formData = {
            startingLocation: document.getElementById('startingLocation').value.trim(),
            destination: document.getElementById('destination').value.trim(),
            numberOfDays: parseInt(document.getElementById('numberOfDays').value),
            budget: parseFloat(document.getElementById('budget').value),
            modeOfTravel: document.getElementById('modeOfTravel').value,
            numberOfTravelers: parseInt(document.getElementById('numberOfTravelers').value),
            email: document.getElementById('email').value.trim(),
            preferences: document.getElementById('preferences').value.trim() || null
        };

        // Validate form data
        if (!formData.startingLocation || !formData.destination || !formData.numberOfDays || 
            !formData.budget || !formData.modeOfTravel || !formData.numberOfTravelers || !formData.email) {
            showMessage('error', 'Please fill in all required fields.');
            resetButton();
            return;
        }

        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(formData.email)) {
            showMessage('error', 'Please enter a valid email address.');
            resetButton();
            return;
        }

        try {
            // Send data to webhook
            const response = await fetch(WEBHOOK_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData)
            });

            // Check if response is ok
            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`Server responded with status ${response.status}: ${errorText || 'Unknown error'}`);
            }

            // Try to parse JSON response
            let data;
            const contentType = response.headers.get('content-type');
            if (contentType && contentType.includes('application/json')) {
                data = await response.json();
            } else {
                // If response is not JSON, check text for email status
                const textResponse = await response.text();
                const lowerText = textResponse.toLowerCase();
                
                // Determine email status from text response
                // If response is successful (200 OK), assume email was sent unless explicitly stated otherwise
                let emailSent = true; // Default to true for successful responses
                
                if (lowerText.includes('email not sent') || 
                    lowerText.includes('failed to send') ||
                    lowerText.includes('email error') ||
                    lowerText.includes('error')) {
                    emailSent = false;
                } else if (lowerText.includes('email sent') || 
                          lowerText.includes('sent successfully') ||
                          lowerText.includes('workflow sent') ||
                          lowerText.includes('success')) {
                    emailSent = true;
                }
                
                console.log('Text response:', textResponse);
                showMessage('success', 'Request submitted successfully!');
                showEmailStatus(emailSent);
                form.reset();
                resetButton();
                return;
            }

            // Determine email status from response
            // Log response for debugging
            console.log('Webhook response:', data);
            
            let emailSent = false;
            
            // Check explicit emailSent field first
            if (data.emailSent === true || data.emailSent === 'true') {
                emailSent = true;
            } else if (data.emailSent === false || data.emailSent === 'false') {
                emailSent = false;
            } else {
                // Check response message/content for indicators
                const responseText = JSON.stringify(data).toLowerCase();
                const messageText = (data.message || '').toLowerCase();
                
                // Look for indicators that email was sent (including "workflow sent")
                if (messageText.includes('email sent') || 
                    messageText.includes('sent successfully') ||
                    messageText.includes('workflow sent') ||
                    messageText.includes('workflow executed') ||
                    messageText.includes('successfully') ||
                    responseText.includes('"emailsent":true') ||
                    responseText.includes('"email_sent":true')) {
                    emailSent = true;
                } else if (messageText.includes('email not sent') ||
                           messageText.includes('failed to send') ||
                           messageText.includes('email error') ||
                           messageText.includes('error')) {
                    emailSent = false;
                } else {
                    // If response is successful (200 OK) and no error, assume email was sent
                    // This handles cases where n8n returns success but doesn't specify email status
                    emailSent = !data.error;
                }
            }

            // Handle response and display email status
            if (data.error) {
                showMessage('error', data.error || 'An error occurred while processing your request.');
                showEmailStatus(false);
            } else {
                showMessage('success', data.message || 'Itinerary generated successfully!');
                showEmailStatus(emailSent);
                form.reset();
            }
        } catch (error) {
            console.error('Error:', error);
            
            // Show email not sent for all errors
            showEmailStatus(false);
            
            // More specific error messages
            if (error.name === 'TypeError' && (error.message.includes('fetch') || error.message.includes('Failed to fetch'))) {
                showMessage('error', 'Unable to connect to the server. Please check your internet connection and try again.');
            } else if (error.message.includes('status')) {
                showMessage('error', 'Server error: ' + error.message);
            } else if (error.name === 'SyntaxError' && error.message.includes('JSON')) {
                showMessage('error', 'Invalid response from server. Please try again later.');
            } else {
                showMessage('error', 'An error occurred: ' + (error.message || 'Unknown error'));
            }
        } finally {
            resetButton();
        }
    });

    function resetButton() {
        submitBtn.disabled = false;
        btnText.style.display = 'inline-block';
        btnLoader.style.display = 'none';
    }

    function showMessage(type, text) {
        messageDiv.className = `message ${type}`;
        messageDiv.textContent = text;
        messageDiv.style.display = 'block';
        
        // Auto-hide success messages after 8 seconds
        if (type === 'success') {
            setTimeout(() => {
                messageDiv.style.display = 'none';
            }, 8000);
        }
    }

    function showEmailStatus(emailSent) {
        if (!emailStatusDiv) return;
        
        emailStatusDiv.className = `email-status ${emailSent ? 'sent' : 'not-sent'}`;
        if (emailSent) {
            emailStatusDiv.innerHTML = `✅ <strong>Email Sent</strong>`;
        } else {
            emailStatusDiv.innerHTML = `⚠️ <strong>Email Not Sent</strong>`;
        }
        emailStatusDiv.style.display = 'block';
    }
});
