function showMessage(message, type) {
    alert(message); // Simple fallback, replace with a UI notification if needed
}

function handleLogout() {
    // Remove stored authentication data
    localStorage.removeItem('jwt');
    localStorage.removeItem('userId');

    chrome.storage.local.remove('userId', function() {
        console.log('User ID removed from storage.');
    });

    // Redirect back to popup.html
    setTimeout(() => {
        window.location.href = 'popup.html'; 
    }, 500); 

    showMessage('Logged out successfully!', 'success');
}

// Add event listener to logout button
document.getElementById('logoutButton').addEventListener('click', handleLogout);
