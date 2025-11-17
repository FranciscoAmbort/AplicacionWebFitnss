document.addEventListener('DOMContentLoaded', function() {
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = '/login';
        return;
    }

    const homeContainer = document.getElementById('home-container');
    
    if (!homeContainer) {
        document.querySelector('main').innerHTML = '<div class="alert alert-danger">Error: No se encontró el contenedor principal #home-container.</div>';
        return;
    }

    const fetchUserDataAndRender = async () => {
        try {
            const response = await fetch('/api/users/me', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            if (!response.ok) {
                if (response.status === 401 || response.status === 403) {
                     throw new Error('AuthenticationError');
                }
                throw new Error('No se pudo obtener la información del usuario.');
            }
            
            const user = await response.json();
            
            if (user.role === 'admin') {
                renderAdminMainMenu();
            } else {
                renderUserMainMenu();
            }
        } catch (error) {
            console.error('Error en home.js:', error.message);
            if (error.message === 'AuthenticationError') {
                localStorage.removeItem('token');
                window.location.href = '/login';
            } else {
                homeContainer.innerHTML = `<div class="alert alert-danger">Ocurrió un error al cargar la página: ${error.message}</div>`;
            }
        }
    };

    const renderUserMainMenu = () => {
        homeContainer.innerHTML = `
            <div class="text-center">
                <h1>Bienvenido</h1>
                <p>Selecciona una opción para ver tu actividad.</p>
                <div class="d-grid gap-3 col-10 mx-auto mt-4" style="max-width: 400px;">
                    <button id="user-metrics-btn" class="btn btn-primary btn-lg"><i class="bi bi-graph-up me-2"></i>Mis Métricas</button>
                    <button id="user-account-btn" class="btn btn-secondary btn-lg"><i class="bi bi-person-circle me-2"></i>Ver Cuenta</button>
                    <button id="logout-btn" class="btn btn-danger btn-lg"><i class="bi bi-box-arrow-right me-2"></i>Cerrar Sesión</button>
                </div>
            </div>
        `;
        document.getElementById('user-metrics-btn').addEventListener('click', renderUserMetricsView);
        document.getElementById('user-account-btn').addEventListener('click', () => renderAccountView('user'));
        document.getElementById('logout-btn').addEventListener('click', logout);
    };
    
    const renderUserMetricsView = () => {
     homeContainer.innerHTML = `
         <div class="text-center"><h1>Mi Actividad</h1><p class="lead">Un resumen de tu progreso y estadísticas.</p></div>
         <div class="row mt-4">
             <div class="col-md-4 mb-4"><div class="card h-100"><div class="card-body"><h5 class="card-title"><i class="bi bi-star-fill text-warning me-2"></i>Top 3 Rutinas</h5><div id="top-routines-metric"><div class="spinner-border spinner-border-sm mt-2"></div></div></div></div></div>
             <div class="col-md-4 mb-4"><div class="card h-100"><div class="card-body"><h5 class="card-title"><i class="bi bi-calendar-week me-2"></i>Frecuencia Semanal</h5><p class="text-muted small">Entrenamientos esta semana</p><div id="weekly-freq-metric" class="fs-1 fw-bold"><div class="spinner-border spinner-border-sm mt-2"></div></div></div></div></div>
             <div class="col-md-4 mb-4"><div class="card h-100"><div class="card-body"><h5 class="card-title"><i class="bi bi-calendar-month me-2"></i>Frecuencia Mensual</h5><p class="text-muted small">Entrenamientos este mes</p><div id="monthly-freq-metric" class="fs-1 fw-bold"><div class="spinner-border spinner-border-sm mt-2"></div></div></div></div></div>

             <div class="col-12 mb-4">
                 <div class="card">
                     <div class="card-body">
                         <h5 class="card-title"><i class="bi bi-bar-chart-line-fill me-2"></i>Progreso en el tiempo</h5>
                         <div style="height: 300px;"> <canvas id="monthlyWorkoutChart"></canvas>
                         </div>
                         <div id="chart-loading-spinner" class="text-center mt-3" style="display: none;">
                             <div class="spinner-border spinner-border-sm"></div> Cargando gráfico...
                         </div>
                         <div id="chart-error-message" class="alert alert-danger mt-3" style="display: none;"></div>
                     </div>
                 </div>
             </div>
             </div>
         <div class="text-center mt-3"><button id="back-to-main-menu-btn" class="btn btn-secondary"><i class="bi bi-arrow-left me-2"></i>Volver al Menú</button></div>
     `;
     loadUserMetrics();
     document.getElementById('back-to-main-menu-btn').addEventListener('click', renderUserMainMenu);
 };
    
   const loadUserMetrics = () => {
     loadTopRoutines();
     loadWeeklyFrequency();
     loadMonthlyFrequency();
     loadMonthlyFrequencyChart(); 
 };

    const loadTopRoutines = async () => {
        const container = document.getElementById('top-routines-metric');
        try {
            const response = await fetch('/api/user/metrics/top-routines', { headers: { 'Authorization': `Bearer ${token}` } });
            if (!response.ok) throw new Error('No se pudo cargar.');
            const data = await response.json();
            if (!data.top3 || data.top3.length === 0) {
                container.innerHTML = '<p class="text-muted">Aún no hay datos de rutinas.</p>';
                return;
            }
            let listHTML = '<ul class="list-group list-group-flush text-start">';
            data.top3.forEach(routine => {
                listHTML += `<li class="list-group-item d-flex justify-content-between align-items-center">${routine.routineName || 'Rutina sin nombre'}<span class="badge bg-primary rounded-pill">${routine.usageCount}</span></li>`;
            });
            listHTML += '</ul>';
            container.innerHTML = listHTML;
        } catch (error) {
            container.innerHTML = `<small class="text-danger">${error.message}</small>`;
        }
    };

    const loadWeeklyFrequency = async () => {
        const container = document.getElementById('weekly-freq-metric');
        try {
            const response = await fetch('/api/user/metrics/weekly-frecuency', { headers: { 'Authorization': `Bearer ${token}` } });
            if (!response.ok) throw new Error('Error');
            const data = await response.json();
            const now = new Date();
            const startOfYear = new Date(now.getFullYear(), 0, 1);
            const weekNumber = Math.ceil((((now.getTime() - startOfYear.getTime()) / 86400000) + startOfYear.getDay() + 1) / 7);
            const currentWeekStr = `${now.getFullYear()}-W${String(weekNumber).padStart(2, '0')}`;
            const currentWeekData = data.workoutsByWeek.find(w => w.week === currentWeekStr);
            container.textContent = currentWeekData ? currentWeekData.totalWorkouts : '0';
        } catch (error) {
            container.textContent = '-';
        }
    };
    
    const loadMonthlyFrequency = async () => {
        const container = document.getElementById('monthly-freq-metric');
        try {
            const response = await fetch('/api/user/metrics/monthly-frecuency?months=1', { headers: { 'Authorization': `Bearer ${token}` } });
            if (!response.ok) throw new Error('Error');
            const data = await response.json();
            const now = new Date();
            const currentMonthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
            const currentMonthData = data.workoutsByMonth.find(w => w.month === currentMonthStr);
            container.textContent = currentMonthData ? currentMonthData.totalWorkouts : '0';
        } catch (error) {
            container.textContent = '-';
        }
    };

 const loadMonthlyFrequencyChart = async () => {
     const canvas = document.getElementById('monthlyWorkoutChart');
     const spinner = document.getElementById('chart-loading-spinner');
     const errorDiv = document.getElementById('chart-error-message');
     let chartInstance = null; // Para destruir gráfico anterior si existe

     if (!canvas) return; // Salir si el canvas no existe

     const ctx = canvas.getContext('2d');
     spinner.style.display = 'block';
     errorDiv.style.display = 'none';

     // Destruir instancia anterior si existe (útil si se recarga)
     if (Chart.getChart(canvas)){
         Chart.getChart(canvas).destroy();
     }

     try {
         // Llama al endpoint que creaste (ajusta la URL si es necesario)
         // Usamos el endpoint `/api/user/metrics/monthly-frecuency` que ya existe
         const response = await fetch('/api/user/metrics/monthly-frecuency?months=6', {
              headers: { 'Authorization': `Bearer ${token}` }
         });

         if (!response.ok) {
             const errData = await response.json();
             throw new Error(errData.error || 'No se pudo cargar los datos del gráfico.');
         }
         const data = await response.json();

         spinner.style.display = 'none';

         if (!data.workoutsByMonth || data.workoutsByMonth.length === 0) {
             errorDiv.textContent = 'No hay datos de entrenamientos mensuales para mostrar.';
             errorDiv.classList.remove('alert-danger');
             errorDiv.classList.add('alert-info');
             errorDiv.style.display = 'block';
             return;
         }

         // Preparar datos para Chart.js
         const labels = data.workoutsByMonth.map(item => {
             // Formatear 'YYYY-MM' a 'Mmm YYYY' (ej: Oct 2025)
             const [year, month] = item.month.split('-');
             const date = new Date(year, month - 1); // 
             return date.toLocaleString('es-AR', { month: 'short', year: 'numeric' });
         });
         const workoutCounts = data.workoutsByMonth.map(item => item.totalWorkouts);

         // Crear el gráfico
         chartInstance = new Chart(ctx, {
             type: 'bar',
             data: {
                 labels: labels,
                 datasets: [{
                     label: 'Entrenamientos Completados',
                     data: workoutCounts,
                     backgroundColor: 'rgba(65, 90, 119, 0.7)', 
                     borderColor: 'rgba(119, 141, 169, 1)', 
                     borderWidth: 1
                 }]
             },
             options: {
                 responsive: true,
                 maintainAspectRatio: false, // Permite que el gráfico llene el contenedor div
                 scales: {
                     y: {
                         beginAtZero: true,
                         ticks: {
                             color: '#E0E1DD', 
                             stepSize: 1 
                         },
                          grid: {
                             color: 'rgba(119, 141, 169, 0.2)' 
                          }
                     },
                     x: {
                          ticks: {
                             color: '#E0E1DD' 
                          },
                          grid: {
                             display: false 
                          }
                     }
                 },
                 plugins: {
                     legend: {
                         display: false 
                     },
                     tooltip: {
                          callbacks: {
                             label: function(context) {
                                 let label = context.dataset.label || '';
                                 if (label) {
                                     label += ': ';
                                 }
                                 if (context.parsed.y !== null) {
                                     label += context.parsed.y + ' entrenamientos';
                                 }
                                 return label;
                             }
                          }
                     }
                 }
             }
         });

     } catch (error) {
         spinner.style.display = 'none';
         errorDiv.textContent = `Error al cargar el gráfico: ${error.message}`;
         errorDiv.classList.remove('alert-info');
         errorDiv.classList.add('alert-danger');
         errorDiv.style.display = 'block';
         console.error(error);
     }
 };
    const renderAdminMainMenu = () => {
        homeContainer.innerHTML = `
            <div class="text-center">
                <h1>Panel de Administrador</h1>
                <p>Selecciona una opción para continuar.</p>
                <div class="d-grid gap-3 col-10 mx-auto mt-4" style="max-width: 400px;">
                    <button id="metrics-btn" class="btn btn-primary btn-lg"><i class="bi bi-graph-up me-2"></i>Métricas Globales</button>
                    <button id="account-btn" class="btn btn-secondary btn-lg"><i class="bi bi-person-gear me-2"></i>Ver Mi Cuenta</button>
                    <button id="logout-btn" class="btn btn-danger btn-lg"><i class="bi bi-box-arrow-right me-2"></i>Cerrar Sesión</button>
                </div>
            </div>
        `;
        document.getElementById('metrics-btn').addEventListener('click', renderAdminMetricsView);
        document.getElementById('account-btn').addEventListener('click', () => renderAccountView('admin'));
        document.getElementById('logout-btn').addEventListener('click', logout);
    };
    
    const renderAdminMetricsView = () => {
        homeContainer.innerHTML = `
            <div class="text-center"><h1>Métricas Globales</h1><p class="lead">Un resumen de la actividad de la plataforma.</p></div>
            <div class="row mt-4 justify-content-center">
                <div class="col-md-6 mb-4">
                    <div class="card h-100">
                        <div class="card-body">
                            <h5 class="card-title"><i class="bi bi-star-fill text-warning me-2"></i>Rutinas Más Populares</h5>
                            <div id="popular-routines-metric"><div class="spinner-border spinner-border-sm mt-2"></div></div>
                        </div>
                    </div>
                </div>
                <div class="col-md-6 mb-4">
                    <div class="card h-100">
                        <div class="card-body">
                            <h5 class="card-title"><i class="bi bi-fire text-danger me-2"></i>Ejercicios Más Populares</h5>
                            <div id="popular-exercises-metric"><div class="spinner-border spinner-border-sm mt-2"></div></div>
                        </div>
                    </div>
                </div>
            </div>
            <div class="text-center mt-3"><button id="back-to-main-menu-btn" class="btn btn-secondary"><i class="bi bi-arrow-left me-2"></i>Volver al Menú</button></div>
        `;
        
        loadPopularRoutines();
        loadPopularExercises();
        
        document.getElementById('back-to-main-menu-btn').addEventListener('click', renderAdminMainMenu);
    };
    
    const loadPopularRoutines = async () => {
        const container = document.getElementById('popular-routines-metric');
        try {
            const response = await fetch('/api/admin/metrics/popular-routines', { headers: { 'Authorization': `Bearer ${token}` } });
            if (!response.ok) throw new Error('No se pudo cargar.');
            const data = await response.json();
            
            if (!data || data.length === 0) {
                container.innerHTML = '<p class="text-muted">Aún no hay datos de rutinas.</p>';
                return;
            }

            let listHTML = '<ul class="list-group list-group-flush text-start">';
            data.forEach(routine => {
                listHTML += `<li class="list-group-item d-flex justify-content-between align-items-center">${routine.routineName || 'Rutina sin nombre'}<span class="badge bg-primary rounded-pill">${routine.usageCount}</span></li>`;
            });
            listHTML += '</ul>';
            container.innerHTML = listHTML;

        } catch (error) {
            container.innerHTML = `<small class="text-danger">${error.message}</small>`;
        }
    };

    const loadPopularExercises = async () => {
        const container = document.getElementById('popular-exercises-metric');
        try {
            const response = await fetch('/api/admin/metrics/popular-exercises', { headers: { 'Authorization': `Bearer ${token}` } });
            if (!response.ok) throw new Error('No se pudo cargar.');
            const data = await response.json();

            if (!data || data.length === 0) {
                container.innerHTML = '<p class="text-muted">Aún no hay datos de ejercicios.</p>';
                return;
            }

            let listHTML = '<ul class="list-group list-group-flush text-start">';
            data.forEach(exercise => {
                listHTML += `<li class="list-group-item d-flex justify-content-between align-items-center">${exercise.exerciseName || 'Ejercicio sin nombre'}<span class="badge bg-primary rounded-pill">${exercise.usageCount}</span></li>`;
            });
            listHTML += '</ul>';
            container.innerHTML = listHTML;

        } catch (error) {
            container.innerHTML = `<small class="text-danger">${error.message}</small>`;
        }
    };
    
    const renderAccountView = (role) => {
        const backButtonFunction = role === 'admin' ? renderAdminMainMenu : renderUserMainMenu;
        homeContainer.innerHTML = `
             <div class="text-center">
                <h1>Gestionar Mi Cuenta</h1>
                <p>Opciones para tu cuenta.</p>
                <div class="d-grid gap-3 col-10 mx-auto mt-4" style="max-width: 400px;">
                    <button class="btn btn-info" data-bs-toggle="modal" data-bs-target="#viewDataModal">
                        <i class="bi bi-eye-fill me-2"></i>Ver Mis Datos
                    </button>
                    <button class="btn btn-warning" data-bs-toggle="modal" data-bs-target="#updateDataModal">
                        <i class="bi bi-pencil-square me-2"></i>Cambiar Datos de la Cuenta
                    </button>
                    <button class="btn btn-dark" data-bs-toggle="modal" data-bs-target="#updatePasswordModal">
                        <i class="bi bi-key-fill me-2"></i>Cambiar Contraseña
                    </button>
                    <hr>
                    <button id="back-to-main-menu-btn" class="btn btn-secondary"><i class="bi bi-arrow-left me-2"></i>Volver al Menú</button>
                </div>
            </div>

            <div class="modal fade" id="viewDataModal" tabindex="-1">
              <div class="modal-dialog">
                <div class="modal-content">
                  <div class="modal-header"><h5 class="modal-title">Mis Datos</h5><button type="button" class="btn-close" data-bs-dismiss="modal"></button></div>
                  <div class="modal-body" id="view-data-modal-body"><div class="spinner-border"></div></div>
                </div>
              </div>
            </div>

            <div class="modal fade" id="updateDataModal" tabindex="-1">
              <div class="modal-dialog">
                <div class="modal-content">
                  <div class="modal-header"><h5 class="modal-title">Actualizar Mis Datos</h5><button type="button" class="btn-close" data-bs-dismiss="modal"></button></div>
                  <div class="modal-body" id="update-data-modal-body">
                    <form id="update-data-form">
                        <div class="mb-3"><label for="update-name" class="form-label">Nombre</label><input type="text" id="update-name" class="form-control" required></div>
                        <div class="mb-3"><label for="update-email" class="form-label">Email</label><input type="email" id="update-email" class="form-control" required></div>
                        <div class="mb-3"><label for="update-dni" class="form-label">DNI</label><input type="text" id="update-dni" class="form-control" required></div>
                        <button type="submit" class="btn btn-primary">Guardar Cambios</button>
                    </form>
                  </div>
                </div>
              </div>
            </div>

            <div class="modal fade" id="updatePasswordModal" tabindex="-1">
              <div class="modal-dialog">
                <div class="modal-content">
                  <div class="modal-header"><h5 class="modal-title">Cambiar Contraseña</h5><button type="button" class="btn-close" data-bs-dismiss="modal"></button></div>
                  <div class="modal-body">
                     <form id="update-password-form">
                        <div class="mb-3"><label for="new-password" class="form-label">Nueva Contraseña</label><input type="password" id="new-password" class="form-control" required minlength="8"></div>
                        <div id="password-feedback" class="form-text">Debe tener al menos 8 caracteres, una mayúscula, una minúscula y un número.</div>
                        <button type="submit" class="btn btn-primary mt-3">Actualizar Contraseña</button>
                    </form>
                  </div>
                </div>
              </div>
            </div>
        `;

        document.getElementById('back-to-main-menu-btn').addEventListener('click', backButtonFunction);
        
        document.getElementById('viewDataModal').addEventListener('show.bs.modal', showViewDataModal);
        document.getElementById('updateDataModal').addEventListener('show.bs.modal', showUpdateDataModal);
        document.getElementById('update-data-form').addEventListener('submit', handleUpdateData);
        document.getElementById('update-password-form').addEventListener('submit', handleUpdatePassword);
    };

    const showViewDataModal = async () => {
        const modalBody = document.getElementById('view-data-modal-body');
        modalBody.innerHTML = '<div class="spinner-border"></div>';
        try {
            const response = await fetch('/api/users/me', { headers: { 'Authorization': `Bearer ${token}` } });
            if (!response.ok) throw new Error('No se pudieron obtener los datos.');
            const user = await response.json();
            
            modalBody.innerHTML = `
                <ul class="list-group">
                    <li class="list-group-item"><strong>Nombre:</strong> ${user.name}</li>
                    <li class="list-group-item"><strong>Email:</strong> ${user.email}</li>
                    <li class="list-group-item"><strong>DNI:</strong> ${user.dni}</li>
                    <li class="list-group-item"><strong>Rol:</strong> ${user.role}</li>
                </ul>
            `;
        } catch (error) {
            modalBody.innerHTML = `<div class="alert alert-danger">${error.message}</div>`;
        }
    };
    
    const showUpdateDataModal = async () => {
        try {
            const response = await fetch('/api/users/me', { headers: { 'Authorization': `Bearer ${token}` } });
            if (!response.ok) throw new Error('No se pudieron obtener los datos actuales.');
            const user = await response.json();
            document.getElementById('update-name').value = user.name;
            document.getElementById('update-email').value = user.email;
            document.getElementById('update-dni').value = user.dni;
        } catch (error) {
            document.getElementById('update-data-modal-body').innerHTML = `<div class="alert alert-danger">${error.message}</div>`;
        }
    };

    const handleUpdateData = async (event) => {
        event.preventDefault();
        const name = document.getElementById('update-name').value;
        const email = document.getElementById('update-email').value;
        const dni = document.getElementById('update-dni').value;
        
        const response = await fetch('/api/users/me', { headers: { 'Authorization': `Bearer ${token}` } });
        const user = await response.json();
        
        try {
            const updateResponse = await fetch('/api/users', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({ name, email, dni, role: user.role, password: "password" }) // El password es un campo requerido por el DTO
            });
            if (!updateResponse.ok) {
                 const errorData = await updateResponse.json();
                 throw new Error(errorData.error || 'Error al actualizar.');
            }
            showAppAlert('¡Datos actualizados con éxito!');
            bootstrap.Modal.getInstance(document.getElementById('updateDataModal')).hide();
        } catch (error) {
            showAppAlert(error.message);
        }
    };

    const handleUpdatePassword = async (event) => {
        event.preventDefault();
        const password = document.getElementById('new-password').value;
        try {
            const response = await fetch('/api/user/password', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({ password })
            });
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Error al cambiar la contraseña.');
            }
            showAppAlert('¡Contraseña actualizada con éxito!');
            bootstrap.Modal.getInstance(document.getElementById('updatePasswordModal')).hide();
        } catch (error) {
            showAppAlert(error.message);
        }
    };

    const logout = () => {
        localStorage.removeItem('token');
        window.location.href = '/login';
    };

    /**
     * Muestra un modal de alerta de Bootstrap dinámico.
     * @param {string} message El mensaje a mostrar.
     */
    const showAppAlert = (message) => {
        const modalElement = document.createElement('div');
        modalElement.classList.add('modal', 'fade');
        modalElement.setAttribute('tabindex', '-1');
        modalElement.setAttribute('aria-hidden', 'true');
        
        modalElement.innerHTML = `
            <div class="modal-dialog modal-sm modal-dialog-centered">
                <div class="modal-content">
                    <div class="modal-body text-center p-4">
                        <p class="mb-0">${message}</p>
                    </div>
                    <div class="modal-footer border-0 pt-0">
                        <button type="button" class="btn btn-primary w-100" data-bs-dismiss="modal">Cerrar</button>
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(modalElement);
        
        const appAlertModal = new bootstrap.Modal(modalElement);
        
        modalElement.addEventListener('hidden.bs.modal', () => {
            document.body.removeChild(modalElement);
        });
        

        appAlertModal.show();
    };
 
    fetchUserDataAndRender();
});