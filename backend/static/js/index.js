document.addEventListener('DOMContentLoaded', function() {
    const token = localStorage.getItem('token');
    const userInfoDiv = document.getElementById('userInfo');

    if (!token) {
        window.location.href = '/login';
        return;
    }

    fetch('/api/users/me', {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${token}`,
        },
    })
    .then(response => {
        if (!response.ok) {
            throw new Error('No se pudo obtener la información del usuario.');
        }
        return response.json();
    })
    .then(data => {
        userInfoDiv.innerHTML = `
            <p><strong>ID:</strong> ${data.ID}</p>
            <p><strong>Nombre:</strong> ${data.name}</p>
            <p><strong>Email:</strong> ${data.email}</p>
            <p><strong>DNI:</strong> ${data.dni}</p>
            <p><strong>Rol:</strong> ${data.role}</p>
        `;
    })
    .catch(error => {
        console.error('Error:', error);
        // Si el token no es válido, redirigir a login
        localStorage.removeItem('token');
        window.location.href = '/login';
    });

    document.getElementById('logoutBtn').addEventListener('click', function() {
        localStorage.removeItem('token');
        window.location.href = '/login';
    });
});