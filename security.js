


const API_BASE = 'http://localhost:8081/api/v1/auth';
let authToken = localStorage.getItem('jwt');

// Check if already logged in
if (authToken) {
    showProtectedContent();
}

// Handle registration
document.getElementById('registerForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('regUsername').value;
    const password = document.getElementById('regPassword').value;

    try {
        const response = await fetch(`${API_BASE}/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ username, password })
        });

        const data = await response.json();
        if (response.ok) {
            showMessage('Registration successful! Please login.', 'success');
        } else {
            showMessage(data.message || 'Registration failed', 'error');
        }
    } catch (error) {
        showMessage('Error connecting to server', 'error');
    }
});

// Handle login
document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('loginUsername').value;
    const password = document.getElementById('loginPassword').value;

    try {
        const response = await fetch(`${API_BASE}/authenticate`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ username, password })
        });

        const data = await response.json();
        if (response.ok) {
            authToken = data.token;
            localStorage.setItem('jwt', authToken);
            showProtectedContent();
            showMessage('Login successful!', 'success');
        } else {
            showMessage(data.message || 'Login failed', 'error');
        }
    } catch (error) {
        showMessage('Error connecting to server', 'error');
    }
});

// Test protected endpoint
async function testProtectedEndpoint() {
    try {
        const response = await fetch('http://localhost:8081/api/wishlist/test', {
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });

        if (response.ok) {
            const data = await response.text();
            document.getElementById('protectedMessage').innerHTML = 
                `<div class="success">Response: ${data}</div>`;
        } else {
            document.getElementById('protectedMessage').innerHTML = 
                `<div class="error">Error: ${response.status} - ${response.statusText}</div>`;
        }
    } catch (error) {
        document.getElementById('protectedMessage').innerHTML = 
            `<div class="error">Error: ${error.message}</div>`;
    }
}

function showMessage(message, type) {
    const messageDiv = document.getElementById('message');
    messageDiv.innerHTML = `<div class="${type}">${message}</div>`;
    setTimeout(() => messageDiv.innerHTML = '', 3000);
}

function showProtectedContent() {
    document.querySelectorAll('.auth-section').forEach(el => el.style.display = 'none');
    document.querySelector('.protected-section').style.display = 'block';
}