document.addEventListener('DOMContentLoaded', function() {
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = '/login';
        return;
    }
    
    const mainContainer = document.getElementById('history-container');
    let historyModal; // Para la ventana emergente "única"
    let allUserWorkouts = []; // Caché de entrenamientos del usuario
    const routineCache = {}; // Caché para nombres de rutinas
    const exerciseCache = {}; // Caché para nombres de ejercicios

    const fetchUserRoleAndRender = async () => {
        // Obtenemos la referencia al contenedor principal
        const mainContainer = document.getElementById('history-container');

        try {
            const response = await fetch('/api/users/me', { headers: { 'Authorization': `Bearer ${token}` } });
            if (!response.ok) throw new Error('Error de autenticación');
            const user = await response.json();

            if (user.role === 'user') {
                const profileResponse = await fetch('/api/user/profiles/me', { headers: { 'Authorization': `Bearer ${token}` } });
                if (!profileResponse.ok && (profileResponse.status === 404 || profileResponse.status === 400)) {
                    // No tiene perfil, mostrar mensaje y detener
                    // Limpiamos el contenedor PRINCIPAL (eliminando el spinner) ANTES de mostrar el mensaje
                    mainContainer.innerHTML = `
                        <div class="container mt-5 text-center alert alert-warning">
                             <i class="bi bi-exclamation-triangle-fill fs-3 mb-2"></i>
                            <p class="mb-0">Parece que no tienes un perfil creado.</p>
                            <p>Por favor, crea uno <a href="/profile" class="alert-link">aquí</a> para ver tu historial.</p>
                        </div>
                    `;
                    return; // Detiene la ejecución
                } else if (!profileResponse.ok) {
                    // Otro error al buscar perfil
                    throw new Error('No se pudo verificar el perfil de usuario.');
                }
                 // Si la respuesta fue OK, tiene perfil, continuamos...
            }
            // Si es admin o es user CON perfil, renderiza normal
            // El spinner inicial se reemplazará por el contenido de renderAdminPage/renderUserPage
            if (user.role === 'admin') {
                renderAdminPage();
            } else {
                renderUserPage();
            }
        } catch(e) {
            console.error('Error en history.js:', e);
             // Limpiamos el contenedor PRINCIPAL (eliminando spinner) ANTES de mostrar el error
             mainContainer.innerHTML = ''; // Limpia el spinner

             if (e.message.includes('autenticación') || e.message.includes('perfil')) {
                 localStorage.removeItem('token');
                 window.location.href = '/login';
             } else {
                 mainContainer.innerHTML = `<div class="alert alert-danger">Error al cargar la página de historial: ${e.message}</div>`;
             }
        }
    };

    const renderAdminPage = () => {
        mainContainer.innerHTML = `
            <h2><i class="bi bi-shield-lock me-2"></i>Visor de Logs del Sistema</h2>
            <p>Aquí se muestran todos los logs de la API, del más reciente al más antiguo.</p>
            
            <form id="filterLogsForm" class="row g-3 mb-4 p-3 border rounded bg-light">
                <div class="col-md-5">
                    <label for="logDateFrom" class="form-label">Desde</label>
                    <input type="date" class="form-control" id="logDateFrom">
                </div>
                <div class="col-md-5">
                    <label for="logDateTo" class="form-label">Hasta</label>
                    <input type="date" class="form-control" id="logDateTo">
                </div>
                <div class="col-md-2 d-flex align-items-end">
                    <button type="submit" class="btn btn-primary w-100">Filtrar</button>
                </div>
            </form>

            <div id="logs-list-container">
                <div class="text-center" id="logs-spinner">
                    <div class="spinner-border" role="status"><span class="visually-hidden">Cargando...</span></div>
                </div>
            </div>
        `;

        const filterForm = document.getElementById('filterLogsForm');
        filterForm.addEventListener('submit', (e) => {
            e.preventDefault();
            fetchLogs();
        });

        fetchLogs(); // Carga inicial
    };

    const fetchLogs = async () => {
        const spinner = document.getElementById('logs-spinner');
        const container = document.getElementById('logs-list-container');
        if (spinner) spinner.style.display = 'block';
        
        // No limpiar el contenedor si es la primera carga (para que el spinner esté dentro)
        if (container.innerHTML !== '') {
             container.innerHTML = ''; 
        }

        const dateFrom = document.getElementById('logDateFrom').value;
        const dateTo = document.getElementById('logDateTo').value;
        
        const params = new URLSearchParams();
        if (dateFrom) params.append('dateFrom', new Date(dateFrom).toISOString());
        if (dateTo) params.append('dateTo', new Date(dateTo).toISOString());

        try {
            const response = await fetch(`/api/admin/logs?${params.toString()}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!response.ok) throw new Error('No se pudieron cargar los logs.');
            const logs = await response.json();

            if (spinner) spinner.style.display = 'none';
            if (!logs || logs.length === 0) {
                container.innerHTML = '<div class="alert alert-info">No se encontraron logs para los filtros seleccionados.</div>';
                return;
            }

            // Renderizar los logs en una tabla
            container.innerHTML = `
                <table class="table table-striped table-hover small">
                    <thead class="table-dark">
                        <tr>
                            <th>Fecha y Hora</th>
                            <th>Método</th>
                            <th>Ruta</th>
                            <th>Status</th>
                            <th>Duración</th>
                            <th>User ID</th>
                        </tr>
                    </thead>
                    <tbody id="logs-table-body">
                    </tbody>
                </table>
            `;
            const tableBody = document.getElementById('logs-table-body');
            logs.forEach(log => {
                const date = new Date(log.timestamp);
                const statusColor = log.status_code >= 400 ? 'text-danger' : (log.status_code >= 300 ? 'text-warning' : 'text-success');
                tableBody.innerHTML += `
                    <tr>
                        <td>${date.toLocaleString()}</td>
                        <td><strong>${log.method}</strong></td>
                        <td>${log.path}</td>
                        <td><strong class="${statusColor}">${log.status_code}</strong></td>
                        <td>${log.duration_ms} ms</td>
                        <td>${log.user_id || 'N/A'}</td>
                    </tr>
                `;
            });

        } catch (error) {
            if (spinner) spinner.style.display = 'none';
            container.innerHTML = `<div class="alert alert-danger">${error.message}</div>`;
        }
    };

    const renderUserPage = () => {
        mainContainer.innerHTML = `
            <div class="d-flex justify-content-between align-items-center mb-3">
                <h2>Mi Historial</h2>
            </div>
            
            <div class="accordion mb-4" id="filterAccordion">
                <div class="accordion-item">
                    <h2 class="accordion-header">
                        <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#collapseOne">
                            <i class="bi bi-funnel-fill me-2"></i> Filtros
                        </button>
                    </h2>
                    <div id="collapseOne" class="accordion-collapse collapse" data-bs-parent="#filterAccordion">
                        <div class="accordion-body">
                            <form id="filterWorkoutsForm" class="row g-3">
                                <div class="col-md-6">
                                    <label for="workoutDateFrom" class="form-label">Desde</label>
                                    <input type="date" class="form-control" id="workoutDateFrom">
                                </div>
                                <div class="col-md-6">
                                    <label for="workoutDateTo" class="form-label">Hasta</label>
                                    <input type="date" class="form-control" id="workoutDateTo">
                                </div>
                                <div class="col-md-6">
                                    <label for="durationFrom" class="form-label">Duración Mín. (min)</label>
                                    <input type="number" class="form-control" id="durationFrom" placeholder="0">
                                </div>
                                <div class="col-md-6">
                                    <label for="durationTo" class="form-label">Duración Máx. (min)</label>
                                    <input type="number" class="form-control" id="durationTo" placeholder="120">
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            </div>

            <div id="workouts-list-container">
                <div class="text-center" id="workouts-spinner">
                    <div class="spinner-border" role="status"><span class="visually-hidden">Cargando...</span></div>
                </div>
            </div>

            <div class="modal fade" id="historyModal" tabindex="-1">
                <div class="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title" id="historyModalTitle"></h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body" id="historyModalBody">
                            </div>
                        <div class="modal-footer" id="historyModalFooter">
                            </div>
                    </div>
                </div>
            </div>
        `;

        historyModal = new bootstrap.Modal(document.getElementById('historyModal'));
        
        // Carga inicial
        fetchAndRenderWorkouts();

        // Aplicar filtros en el frontend cada vez que cambian
        document.getElementById('filterWorkoutsForm').addEventListener('input', renderWorkouts);
    };

    const fetchAndRenderWorkouts = async () => {
        const spinner = document.getElementById('workouts-spinner');
        try {
            const response = await fetch('/api/user/workouts/me', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!response.ok) throw new Error('No se pudo cargar tu historial de entrenamientos.');
            
            allUserWorkouts = await response.json();
            
            if (!allUserWorkouts || allUserWorkouts.length === 0) {
                spinner.style.display = 'none';
                document.getElementById('workouts-list-container').innerHTML = `
                    <div class="alert alert-info text-center">
                        <h5>¡Aún no tienes entrenamientos!</h5>
                        <p>Completa tu primer entrenamiento desde la pestaña "Entrenar" para verlo aquí.</p>
                    </div>`;
                return;
            }

            // Ordenar por fecha más reciente (en el frontend)
            allUserWorkouts.sort((a, b) => new Date(b.date) - new Date(a.date));
            
            spinner.style.display = 'none';
            renderWorkouts(); // Renderizar la lista filtrada (inicialmente sin filtros)

        } catch (error) {
            spinner.style.display = 'none';
            document.getElementById('workouts-list-container').innerHTML = `<div class="alert alert-danger">${error.message}</div>`;
        }
    };

    const renderWorkouts = async () => {
        const container = document.getElementById('workouts-list-container');
        container.innerHTML = ''; // Limpiar lista

        const dateFrom = document.getElementById('workoutDateFrom').value;
        const dateTo = document.getElementById('workoutDateTo').value;
        const durationFrom = parseInt(document.getElementById('durationFrom').value) || 0;
        const durationTo = parseInt(document.getElementById('durationTo').value) || Infinity;

        const filteredWorkouts = allUserWorkouts.filter(workout => {
            const workoutDate = new Date(workout.date);
            workoutDate.setHours(0, 0, 0, 0); // Ignorar hora para comparar fechas

            if (dateFrom && workoutDate < new Date(dateFrom)) return false;
            if (dateTo && workoutDate > new Date(dateTo)) return false;
            if (workout.duration < durationFrom) return false;
            if (workout.duration > durationTo) return false;
            
            return true;
        });

        if (filteredWorkouts.length === 0) {
            container.innerHTML = '<div class="alert alert-secondary">No se encontraron entrenamientos que coincidan con tus filtros.</div>';
            return;
        }

        const workoutPromises = filteredWorkouts.map(async (workout) => {
            const routineName = await getRoutineName(workout.routineId);
            const workoutDate = new Date(workout.date).toLocaleDateString();

            return `
                <div class="list-group-item">
                    <div class="d-flex w-100 justify-content-between">
                        <h5 class="mb-1">${routineName}</h5>
                        <small>${workoutDate}</small>
                    </div>
                    <p class="mb-1"><strong>Duración:</strong> ${workout.duration} minutos</p>
                    <button class="btn btn-outline-primary btn-sm" onclick="window.historyJsFunctions.showWorkoutExercises('${workout._id}')">
                        <i class="bi bi-card-list me-1"></i> Ver Ejercicios
                    </button>
                </div>
            `;
        });

        const workoutHtml = await Promise.all(workoutPromises);
        container.innerHTML = `<div class="list-group">${workoutHtml.join('')}</div>`;
    };

    // Función para obtener nombre de rutina (con caché)
    const getRoutineName = async (routineId) => {
        if (routineId === '000000000000000000000000') {
            return "Entrenamiento Libre";
        }
        if (routineCache[routineId]) {
            return routineCache[routineId];
        }
        try {
            const res = await fetch(`/api/routines/${routineId}`, { headers: { 'Authorization': `Bearer ${token}` } });
            if (!res.ok) return "Rutina (ID no encontrado)";
            const routine = await res.json();
            routineCache[routineId] = routine.name;
            return routine.name;
        } catch (e) {
            return "Rutina (Error)";
        }
    };

    // Función para obtener nombre de ejercicio (con caché)
    const getExerciseName = async (exerciseId) => {
        if (exerciseCache[exerciseId]) {
            return exerciseCache[exerciseId];
        }
        try {
            const res = await fetch(`/api/exercises/${exerciseId}`, { headers: { 'Authorization': `Bearer ${token}` } });
            if (!res.ok) return "Ejercicio (ID no encontrado)";
            const exercise = await res.json();
            exerciseCache[exerciseId] = exercise.name;
            return exercise.name;
        } catch (e) {
            return "Ejercicio (Error)";
        }
    };
    
    // Función para incrustar video de YouTube
    const getYouTubeEmbedUrl = (url) => {
        if (!url) return '';
        const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
        const match = url.match(regExp);
        return (match && match[2].length == 11) ? `https://www.youtube.com/embed/${match[2]}` : '';
    };


    const showWorkoutExercises = async (workoutId) => {
        const workout = allUserWorkouts.find(w => w._id === workoutId);
        if (!workout) return;

        const modalTitle = document.getElementById('historyModalTitle');
        const modalBody = document.getElementById('historyModalBody');
        const modalFooter = document.getElementById('historyModalFooter');

        modalTitle.textContent = `Ejercicios de tu Sesión (${new Date(workout.date).toLocaleDateString()})`;
        modalBody.innerHTML = '<div class="spinner-border spinner-border-sm"><span class="visually-hidden">Cargando...</span></div>';
        
        // Generar lista de ejercicios
        const exercisePromises = workout.exercises.map(async (ex) => {
            const exerciseName = await getExerciseName(ex.exerciseId);
            return `
                <li class="list-group-item d-flex justify-content-between align-items-center flex-wrap">
                    <a href="#" class="fw-bold text-decoration-none" onclick="window.historyJsFunctions.showExerciseDetails('${ex.exerciseId}', '${workoutId}')">
                        ${exerciseName}
                    </a>
                    <span class="badge bg-secondary p-2 mt-1 mt-md-0">
                        ${ex.sets} series de ${ex.repetitions} reps con ${ex.weight} kg
                    </span>
                </li>
            `;
        });
        
        const exerciseHtml = await Promise.all(exercisePromises);
        modalBody.innerHTML = `<ul class="list-group list-group-flush">${exerciseHtml.join('') || '<li class="list-group-item">No se registraron ejercicios en esta sesión.</li>'}</ul>`;

        modalFooter.innerHTML = '<button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cerrar</button>';
        historyModal.show();
    };
    
    const showExerciseDetails = async (exerciseId, parentWorkoutId) => {
        const modalTitle = document.getElementById('historyModalTitle');
        const modalBody = document.getElementById('historyModalBody');
        const modalFooter = document.getElementById('historyModalFooter');

        modalTitle.textContent = 'Detalle del Ejercicio';
        modalBody.innerHTML = '<div class="spinner-border spinner-border-sm"><span class="visually-hidden">Cargando...</span></div>';

        try {
            const res = await fetch(`/api/exercises/${exerciseId}`, { headers: { 'Authorization': `Bearer ${token}` } });
            if (!res.ok) throw new Error('No se pudo cargar el detalle del ejercicio.');
            const exercise = await res.json();
            
            modalTitle.textContent = `Detalle: ${exercise.name}`;
            
            const embedUrl = getYouTubeEmbedUrl(exercise.instruction);
            const videoHtml = embedUrl
                ? `<div class="ratio ratio-16x9"><iframe src="${embedUrl}" title="Video de YouTube" allowfullscreen></iframe></div>`
                : '<p><em>Video de instrucciones no disponible.</em></p>';

            modalBody.innerHTML = `
                <div class="text-center mb-3">
                    <img src="${exercise.demonstrativeImage || ''}" class="img-fluid rounded" alt="Imagen del ejercicio" style="max-height: 250px;">
                </div>
                <p>${exercise.description}</p>
                <ul class="list-group list-group-flush mb-3">
                    <li class="list-group-item"><strong>Categoría:</strong> ${exercise.category}</li>
                    <li class="list-group-item"><strong>Grupo Muscular:</strong> ${exercise.muscleGroup}</li>
                    <li class="list-group-item"><strong>Dificultad:</strong> ${exercise.difficultyLevel}</li>
                </ul>
                <h4>Instrucciones</h4>
                ${videoHtml}
            `;

            modalFooter.innerHTML = `
                <button type="button" class="btn btn-outline-secondary" onclick="window.historyJsFunctions.showWorkoutExercises('${parentWorkoutId}')">
                    <i class="bi bi-arrow-left me-1"></i> Volver a la lista
                </button>
                <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cerrar</button>
            `;

        } catch (error) {
            modalBody.innerHTML = `<div class="alert alert-danger">${error.message}</div>`;
        }
    };
    window.historyJsFunctions = {
        showWorkoutExercises,
        showExerciseDetails
    };
    fetchUserRoleAndRender();
});