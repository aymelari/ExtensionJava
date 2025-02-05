const API_BASE = 'http://localhost:8081/api/v1/auth';

document.addEventListener("DOMContentLoaded", () => {
    // Clear stored data on initial load
    localStorage.removeItem("jwt");
    localStorage.removeItem("userId");
   

    // Form switch handlers
    document.getElementById('showRegister').addEventListener('click', () => {
        document.getElementById('loginSection').classList.add('hidden');
        document.getElementById('registerSection').classList.remove('hidden');

    });

    document.getElementById('showLogin').addEventListener('click', () => {
        document.getElementById('registerSection').classList.add('hidden');
        document.getElementById('loginSection').classList.remove('hidden');
    });

    // Login form handler
    document.getElementById('loginForm').addEventListener('submit', handleLogin);

    // Registration form handler
    document.getElementById('registerForm').addEventListener('submit', handleRegistration);
});

async function handleLogin(e) {
    e.preventDefault();
    const username = document.getElementById('loginUsername').value;
    const password = document.getElementById('loginPassword').value;


    try {
        const response = await fetch(`${API_BASE}/authenticate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });

        const data = await parseResponse(response);
        
        if (response.ok && data.token && data.userId) {
            localStorage.setItem('jwt', data.token);
            localStorage.setItem('userId', data.userId);
            chrome.storage.local.set({ userId: data.userId }, function() {
                console.log('User ID saved.');
            });

            showMessage('Login successful!', 'success');
            fetchWishlist();
        } else {
            showMessage(data.message || 'Login failed', 'error');
        }
    } catch (error) {
        showMessage(error.message || 'Login failed', 'error');
    }
}

async function handleRegistration(e) {
    e.preventDefault();
    const username = document.getElementById('regUsername').value;
    const password = document.getElementById('regPassword').value;

    try {
        const response = await fetch(`${API_BASE}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });

        const data = await parseResponse(response);
        
        if (response.ok) {
            showMessage('Registration successful! Please login.', 'success');
            // Switch back to login form after successful registration
            document.getElementById('showLogin').click();
        } else {
            showMessage(data.message || 'Registration failed', 'error');
        }
    } catch (error) {
        showMessage(error.message || 'Registration failed', 'error');
    }
}

async function parseResponse(response) {
    const text = await response.text();
    try {
        return JSON.parse(text);
    } catch {
        return { message: text };
    }
}

function showMessage(message, type) {
    const messageDiv = document.getElementById('message');
    messageDiv.textContent = message;
    messageDiv.className = `message ${type}`;
    setTimeout(() => messageDiv.classList.remove(type), 3000);
}

// Automatically fetch Wishlist after login
async function fetchWishlist() {
    const userId = localStorage.getItem('userId');
    const authToken = localStorage.getItem('jwt');


    if (!userId || !authToken) {
        console.log('User is not logged in or token is missing.');
        return;
    }

    try {
        const response = await fetch(`http://localhost:8081/api/wishList/get/${userId}`, {
            headers: {
                'Authorization': `Bearer ${authToken}`,
                'Content-Type': 'application/json'
            }
        });

        // Log the response status and text for debugging
        console.log('Response Status:', response.status);
        const text = await response.text();
        console.log('Response Text:', text);

        // Handle non-OK responses
        if (!response.ok) {
            const error = JSON.parse(text);
            throw new Error(error.message || 'Failed to fetch wishlist.');
        }

        // Parse the JSON response if the body is not empty
        if (text) {
            const wishlist = JSON.parse(text);
            console.log('Fetched Wishlist:', wishlist);

                
                const wishlistTitle = `Your Wishlist`;
                
                const wishlistUrl = `wishlist.html?userId=${userId}&title=${encodeURIComponent(wishlistTitle)}`;
                window.open(wishlistUrl, '_blank');
                
            
        } else {
            console.log('No data returned from the server.');
        }
    } catch (error) {
        console.error('Error fetching wishlist:', error.message);
    }
}

// Function to display success/error messages
function showMessage(message, type) {
    alert(message); // Replace with a better UI notification if needed
}

// Function to show protected content after login
function showProtectedContent() {
    document.querySelector(".auth-section").style.display = "none";
    document.querySelector(".protected-section").style.display = "block";
}

function handleLogout() {
    // Remove stored authentication data
    localStorage.removeItem('jwt');
    localStorage.removeItem('userId');

    chrome.storage.local.remove('userId', function() {
        console.log('User ID removed from storage.');
    });

    // Show login/register section and hide protected content
    document.querySelector(".auth-section").style.display = "block";
    document.querySelector(".protected-section").style.display = "none";

    showMessage('Logged out successfully!', 'success');
}