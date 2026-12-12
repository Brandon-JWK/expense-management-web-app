const apiUrl = '.';
const loginForm = document.getElementById('loginForm');
const errorMessage = document.getElementById('errorMessage');
const loading = document.getElementById('loading');
const loginBtn = document.getElementById('loginBtn');

// Add input animations
document.querySelectorAll('.form-group input').forEach(input => {
    input.addEventListener('focus', function() {
        this.parentElement.parentElement.querySelector('label').style.color = '#667eea';
    });
    
    input.addEventListener('blur', function() {
        this.parentElement.parentElement.querySelector('label').style.color = '#2d3748';
    });
});

loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    
    errorMessage.classList.remove('show');
    loading.classList.add('show');
    loginBtn.disabled = true;
    loginBtn.textContent = 'Logging in...';
    
    try {
        const response = await fetch(`${apiUrl}/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ email, password }),
        });
        
        const data = await response.json();
        
        if (response.ok) {
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            
            loginBtn.textContent = '✓ Success!';
            loginBtn.style.background = 'linear-gradient(135deg, #48bb78 0%, #38a169 100%)';
            
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 500);
        } else {
            errorMessage.textContent = data.error || 'Login failed. Please try again.';
            errorMessage.classList.add('show');
            loginBtn.textContent = 'Login to Dashboard';
        }
    } catch (error) {
        errorMessage.textContent = 'Network error. Please check your connection.';
        errorMessage.classList.add('show');
        loginBtn.textContent = 'Login to Dashboard';
    } finally {
        loading.classList.remove('show');
        loginBtn.disabled = false;
    }
});

// Show / Hide Password Function
const passwordInput = document.getElementById('password');
const togglePassword = document.getElementById('togglePassword');

togglePassword.addEventListener('click', () => {
    const isPassword = passwordInput.type === 'password';
    passwordInput.type = isPassword ? 'text' : 'password';

    // Switch icon emoji
    togglePassword.textContent = isPassword ? '🐵' : '🙈';
});
