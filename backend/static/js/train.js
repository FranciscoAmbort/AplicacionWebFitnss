document.addEventListener('DOMContentLoaded', function() {
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = '/login';
        return;
    }

    // --- VARIABLES GLOBALES ---
    const mainContainer = document.getElementById('train-container');
    let currentUserId = null;
    let activeWorkout = null; // Guarda el entrenamiento que está en curso
    let workoutTimerInterval = null; // Para el cronómetro
    let workoutStartTime = 0; // Para el cronómetro

    // Cachés para no llamar a la API innecesariamente
    const routineCache = {};
    const exerciseCache = {};
    let exerciseCatalogCache = []; // Caché para el catálogo completo de ejercicios

    // Modales reutilizables
    let trainModal; // Modal principal para Crear/Editar Rutina, Ver Detalles
    let exerciseSelectModal; // Modal secundario para seleccionar ejercicios del catálogo
    let exerciseDetailsModal; // Modal TERCIARIO para formulario Peso/Sets/Reps
    let duplicateRoutineModal; // Modal para seleccionar rutina a duplicar

   // --- 1. FUNCIÓN PRINCIPAL DE INICIO 
    const fetchUserRoleAndRender = async () => {
        // Obtenemos la referencia al contenedor principal
        const mainContainer = document.getElementById('train-container');

        try {
            const response = await fetch('/api/users/me', { headers: { 'Authorization': `Bearer ${token}` } });
            if (!response.ok) throw new Error('Error de autenticación');
            const user = await response.json();

            currentUserId = user._id; // Guardamos el ID del usuario

            // /// INICIO: Verificación de perfil para rol 'user' ///
            if (user.role === 'user') {
                const profileResponse = await fetch('/api/user/profiles/me', { headers: { 'Authorization': `Bearer ${token}` } });
                if (!profileResponse.ok && (profileResponse.status === 404 || profileResponse.status === 400)) {
                    // Si no tiene perfil, mostrar mensaje 
                    // Limpiamos el contenedor PRINCIPAL, ANTES de mostrar el mensaje
                    mainContainer.innerHTML = `
                        <div class="container mt-5 text-center alert alert-warning">
                            <i class="bi bi-exclamation-triangle-fill fs-3 mb-2"></i>
                            <p class="mb-0">Parece que no tienes un perfil creado.</p>
                            <p>Por favor, crea uno <a href="/profile" class="alert-link">aquí</a> para poder entrenar.</p>
                        </div>
                    `;
                    return; // Detiene la ejecución
                } else if (!profileResponse.ok) {
                    // Otro error al buscar perfil
                    throw new Error('No se pudo verificar el perfil de usuario.');
                }
                 // Si la respuesta fue OK, el usuario tiene perfil
            }
            
           
            // --- HTML DE LOS MODALES ---
          
             const modalHtml = `
                <div class="modal fade" id="trainModal" tabindex="-1">
                    <div class="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
                        <div class="modal-content">
                            <div class="modal-header"><h5 class="modal-title" id="trainModalTitle"></h5><button type="button" class="btn-close" data-bs-dismiss="modal"></button></div>
                            <div class="modal-body" id="trainModalBody"></div>
                            <div class="modal-footer" id="trainModalFooter"></div>
                        </div>
                    </div>
                </div>
                <div class="modal fade" id="exerciseSelectModal" tabindex="-1">
                     <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable">
                         <div class="modal-content">
                            <div class="modal-header"><h5 class="modal-title">Seleccionar Ejercicio</h5><button type="button" class="btn-close" data-bs-dismiss="modal"></button></div>
                            <div class="modal-body" id="exerciseSelectModalBody"><input type="text" id="exercise-search-input" class="form-control mb-3" placeholder="Buscar ejercicio..."><div id="exercise-catalog-list" class="list-group"><div class="spinner-border spinner-border-sm"></div></div></div>
                        </div>
                    </div>
                </div>
                <div class="modal fade" id="exerciseDetailsModal" tabindex="-1">
                    <div class="modal-dialog modal-dialog-centered">
                        <div class="modal-content">
                            <div class="modal-header"><h5 class="modal-title" id="exerciseDetailsModalTitle"></h5><button type="button" class="btn-close" data-bs-dismiss="modal"></button></div>
                            <div class="modal-body" id="exerciseDetailsModalBody"></div>
                            <div class="modal-footer" id="exerciseDetailsModalFooter"></div>
                        </div>
                    </div>
                </div>
            `;
            const duplicateModalHtml = `
                <div class="modal fade" id="duplicateRoutineModal" tabindex="-1">
                    <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable">
                        <div class="modal-content">
                            <div class="modal-header"><h5 class="modal-title" id="duplicateModalTitle">Seleccionar Rutina para Duplicar</h5><button type="button" class="btn-close" data-bs-dismiss="modal"></button></div>
                            <div class="modal-body" id="duplicateModalBody"><div class="spinner-border spinner-border-sm"></div></div>
                            <div class="modal-footer"><button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button></div>
                        </div>
                    </div>
                </div>
            `;
            
            if (!document.getElementById('trainModal') && !document.getElementById('duplicateRoutineModal')) {
                 document.body.insertAdjacentHTML('beforeend', modalHtml + duplicateModalHtml);
            }
           

            // Inicializamos las instancias de Bootstrap para los modales 
            if (!trainModal) trainModal = new bootstrap.Modal(document.getElementById('trainModal'));
            if (!exerciseSelectModal) exerciseSelectModal = new bootstrap.Modal(document.getElementById('exerciseSelectModal'));
            if (!exerciseDetailsModal) exerciseDetailsModal = new bootstrap.Modal(document.getElementById('exerciseDetailsModal'));
            if (!duplicateRoutineModal) duplicateRoutineModal = new bootstrap.Modal(document.getElementById('duplicateRoutineModal'));

            // Cargamos el catálogo de ejercicios en caché
            fetchExerciseCatalog();

            // Renderizamos la página según el rol 
            if (user.role === 'admin') {
                renderAdminPage(); // Esta función reemplazará el contenido de mainContainer
            } else {
                renderUserPage(); // Esta función reemplazará el contenido de mainContainer
            }

        } catch(e) {
            console.error('Error en fetchUserRoleAndRender (train.js):', e);
            
            mainContainer.innerHTML = ''; 

            // Si el error es de autenticación o perfil, redirige a login
             if (e.message.includes('autenticación') || e.message.includes('perfil')) {
                 localStorage.removeItem('token');
                 window.location.href = '/login';
             } else {
               
                 mainContainer.innerHTML = `<div class="alert alert-danger">Error al cargar la página de entrenamiento: ${e.message}</div>`;
             }
        }
    };
    // --- 2. LÓGICA DE ADMINISTRADOR ---
    const renderAdminPage = () => {
        mainContainer.innerHTML = `
            <h2><i class="bi bi-person-video3 me-2"></i>Entrenamientos Globales</h2>
            <p>Ver la actividad de entrenamientos de todos los usuarios.</p>

            <form id="filterWorkoutsForm" class="row g-3 mb-4 p-3 border rounded bg-light">
                <div class="col-md-5">
                    <label for="workoutDateFrom" class="form-label">Desde</label>
                    <input type="date" class="form-control" id="workoutDateFrom">
                </div>
                <div class="col-md-5">
                    <label for="workoutDateTo" class="form-label">Hasta</label>
                    <input type="date" class="form-control" id="workoutDateTo">
                </div>
                <div class="col-md-2 d-flex align-items-end">
                    <button type="submit" class="btn btn-primary w-100" title="Aplicar Filtros"><i class="bi bi-search"></i></button>
                    <button type="button" id="clearFiltersBtn" class="btn btn-outline-secondary w-100 ms-2" title="Borrar Filtros"><i class="bi bi-x-lg"></i></button>
                </div>
            </form>
            <div id="workouts-list-container" class="text-center">
                <div class="spinner-border" id="admin-spinner" role="status"><span class="visually-hidden">Cargando...</span></div>
            </div>
        `;

        // Asignar eventos
        document.getElementById('filterWorkoutsForm').addEventListener('submit', (e) => {
            e.preventDefault();
            fetchAdminWorkouts();
        });
        document.getElementById('clearFiltersBtn').addEventListener('click', () => {
            document.getElementById('filterWorkoutsForm').reset();
            fetchAdminWorkouts();
        });

        // Cargar con filtro por defecto(dia actual)
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('workoutDateFrom').value = today;
        document.getElementById('workoutDateTo').value = today;
        fetchAdminWorkouts();
    };

    const fetchAdminWorkouts = async () => {
        const spinner = document.getElementById('admin-spinner');
        const container = document.getElementById('workouts-list-container');
        spinner.style.display = 'block';
        container.innerHTML = '';

        const dateFrom = document.getElementById('workoutDateFrom').value;
        const dateTo = document.getElementById('workoutDateTo').value;

        const params = new URLSearchParams();
        if (dateFrom) params.append('dateFrom', new Date(dateFrom).toISOString());
        if (dateTo) params.append('dateTo', new Date(dateTo).toISOString());

        try {
            const res = await fetch(`/api/workouts?${params.toString()}`, { headers: { 'Authorization': `Bearer ${token}` } });
            if (!res.ok) throw new Error('No se pudieron cargar los entrenamientos.');
            let workouts = await res.json();

            spinner.style.display = 'none';
            if (!workouts || workouts.length === 0) {
                container.innerHTML = '<div class="alert alert-info">No se encontraron entrenamientos para los filtros seleccionados.</div>';
                return;
            }

            // Ordenar por fecha recientes
            workouts.sort((a, b) => new Date(b.date) - new Date(a.date));

            const workoutHtmlPromises = workouts.map(async (workout) => {
                const routineName = await getRoutineName(workout.routineId);
                const workoutDate = new Date(workout.date).toLocaleString();
                return `
                    <div class="list-group-item text-start">
                        <div class="d-flex w-100 justify-content-between">
                            <h5 class="mb-1">${routineName}</h5>
                            <small>User: ${workout.userId}</small>
                        </div>
                        <p class="mb-1"><strong>Fecha:</strong> ${workoutDate}</p>
                        <p class="mb-1"><strong>Duración:</strong> ${workout.duration} minutos</p>
                        <button class="btn btn-outline-primary btn-sm" onclick="window.trainJsFunctions.showWorkoutExercises('${workout._id}', true)">
                            <i class="bi bi-card-list me-1"></i> Ver Ejercicios
                        </button>
                    </div>
                `;
            });
            container.innerHTML = `<div class="list-group">${(await Promise.all(workoutHtmlPromises)).join('')}</div>`;

        } catch (error) {
            spinner.style.display = 'none';
            container.innerHTML = `<div class="alert alert-danger">${error.message}</div>`;
        }
    };
    // --- 3. LÓGICA DE USUARIO ---
    const renderUserPage = () => {
        mainContainer.innerHTML = `
            <div id="start-workout-view">
                <div class="text-center">
                    <h1>Entrenar</h1>
                    <p>Selecciona una rutina o empieza un entrenamiento libre.</p>
                </div>

                <div class="d-grid gap-3 col-10 mx-auto mt-4" style="max-width: 450px;">
                    <button id="start-free-workout-btn" class="btn btn-primary btn-lg">
                        <i class="bi bi-play-fill me-2"></i>Empezar Entrenamiento Libre
                    </button>
                    <button id="create-new-routine-btn" class="btn btn-success btn-lg">
                        <i class="bi bi-plus-circle-dotted me-2"></i>Crear Nueva Rutina
                    </button>
                </div>
                <hr>
                <div id="user-routines-container" class="mt-4">
                    <h3 class="text-center">Tus Rutinas Guardadas</h3>
                    <div class="text-center" id="user-routines-spinner">
                        <div class="spinner-border spinner-border-sm" role="status"></div>
                    </div>
                    <div id="user-routines-list" class="list-group mt-3"></div>
                </div>
            </div>
            <div id="active-workout-view" style="display: none;">
                <div class="d-flex justify-content-between align-items-center mb-3">
                    <h2 id="active-routine-name"></h2>
                    <h2 id="workout-timer" class="text-primary fw-bold">00:00:00</h2>
                </div>
                <div class="d-grid gap-2 d-md-flex justify-content-md-end mb-3">
                    <button id="add-exercise-btn" class="btn btn-success"><i class="bi bi-plus-circle me-1"></i> Agregar Ejercicio</button>
                    <button id="finish-workout-btn" class="btn btn-primary"><i class="bi bi-check-circle me-1"></i> Finalizar Entrenamiento</button>
                    <button id="cancel-workout-btn" class="btn btn-danger"><i class="bi bi-trash me-1"></i> Cancelar Entrenamiento</button>
                </div>
                <ul id="active-workout-exercises" class="list-group"></ul>
            </div>
        `;
        // Asignar eventos
        document.getElementById('start-free-workout-btn').addEventListener('click', () => startWorkout(null));
        document.getElementById('create-new-routine-btn').addEventListener('click', showCreateRoutineModal);
        document.getElementById('finish-workout-btn').addEventListener('click', finishWorkout);
        document.getElementById('cancel-workout-btn').addEventListener('click', cancelWorkout);
        document.getElementById('add-exercise-btn').addEventListener('click', showAddExerciseToWorkoutModal);
        // Cargar las rutinas del usuario
        fetchUserRoutines();
    };

    const fetchUserRoutines = async () => {
        const container = document.getElementById('user-routines-list');
        const spinner = document.getElementById('user-routines-spinner');
        try {
            const res = await fetch(`/api/users/${currentUserId}/routines`, { headers: { 'Authorization': `Bearer ${token}` } });
            if (!res.ok) throw new Error('No se pudieron cargar tus rutinas.');
            const routines = await res.json();
            spinner.style.display = 'none';
            container.innerHTML = ''; // Limpiamos la lista
            if (!routines || routines.length === 0) {
                // Evitamos duplicar el mensaje si ya existe
                if (!document.getElementById('no-routines-alert')) {
                    document.getElementById('user-routines-container').innerHTML += '<div id="no-routines-alert" class="alert alert-secondary text-center mt-3">No tienes rutinas guardadas. ¡Crea una!</div>';
                }
                return;
            } else {
                 // Si hay rutinas, nos aseguramos de quitar el mensaje si existía
                 const noRoutinesAlert = document.getElementById('no-routines-alert');
                 if(noRoutinesAlert) noRoutinesAlert.remove();
            }

            // Ordenamos alfabéticamente
            routines.sort((a, b) => a.name.localeCompare(b.name));
            container.innerHTML = routines.map(routine => `
                <div class="list-group-item d-flex flex-wrap justify-content-between align-items-center">
                    <h5 class="mb-0 me-3">${routine.name}</h5>
                    <div class="mt-2 mt-md-0">
                        <button class="btn btn-success btn-sm me-2" onclick="window.trainJsFunctions.startWorkout('${routine.id}')" title="Iniciar esta rutina">
                            <i class="bi bi-play-fill"></i> Empezar
                        </button>
                        <button class="btn btn-outline-secondary btn-sm me-2" onclick="window.trainJsFunctions.showRoutineExercises('${routine.id}')" title="Ver ejercicios">
                            <i class="bi bi-eye"></i> Ver
                        </button>
                        <button class="btn btn-outline-primary btn-sm me-2" onclick="window.trainJsFunctions.showEditRoutineModal('${routine.id}')" title="Editar rutina">
                            <i class="bi bi-pencil"></i> Editar
                        </button>
                        <button class="btn btn-outline-danger btn-sm" onclick="window.trainJsFunctions.handleDeleteRoutine('${routine.id}')" title="Eliminar rutina">
                            <i class="bi bi-trash"></i>
                        </button>
                    </div>
                </div>
            `).join('');

        } catch (error) {
            spinner.style.display = 'none';
            container.innerHTML = `<div class="alert alert-danger">${error.message}</div>`;
        }
    };
    // --- 3.1. Lógica del Entrenamiento Activo ---
    
    const startWorkout = async (routineId) => {
        try {
            // 1. Crear el workout en el backend
            const res = await fetch('/api/user/workouts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({ routineId: routineId || "" }) 
            });
            if (!res.ok) {
                const errData = await res.json();
                throw new Error(errData.error || 'No se pudo iniciar el entrenamiento.');
            }
            activeWorkout = await res.json();

            // 2. Cambiar la vista
            document.getElementById('start-workout-view').style.display = 'none';
            document.getElementById('active-workout-view').style.display = 'block';

            // 3. Iniciar el cronómetro
            workoutStartTime = Date.now();
            updateTimer();
            workoutTimerInterval = setInterval(updateTimer, 1000);

            // 4. Renderizar el entrenamiento activo
            renderActiveWorkout();
        } catch (error) {
           
            await showAppAlert(error.message);
        }
    };

    const renderActiveWorkout = async () => {
        // Asegurarse de que activeWorkout exista
        if (!activeWorkout) return;

        const routineName = activeWorkout.routineId === "000000000000000000000000"
            ? "Entrenamiento Libre"
            : await getRoutineName(activeWorkout.routineId);

        document.getElementById('active-routine-name').textContent = routineName;

        const exerciseList = document.getElementById('active-workout-exercises');
        exerciseList.innerHTML = ''; 

        if (!activeWorkout.exercises || activeWorkout.exercises.length === 0) {
             exerciseList.innerHTML = '<li class="list-group-item text-center">Aún no hay ejercicios. ¡Agrega uno!</li>';
             return;
        }
        const exerciseHtmlPromises = activeWorkout.exercises.map(async (ex) => {
            const exerciseName = await getExerciseName(ex.exerciseId);
            return `
                <li class="list-group-item" data-exercise-id="${ex.exerciseId}">
                    <div class="d-flex justify-content-between align-items-center flex-wrap">
                        <a href="#" class="h5 mb-1 text-decoration-none" onclick="event.preventDefault(); window.trainJsFunctions.showExerciseDetails('${ex.exerciseId}', 'renderActiveWorkout')">
                            ${exerciseName}
                        </a>
                        <span class="badge bg-secondary p-2">${ex.sets} series x ${ex.repetitions} reps @ ${ex.weight} kg</span>
                    </div>
                    <div class="mt-2">
                        <button class="btn btn-outline-success btn-sm me-2" onclick="window.trainJsFunctions.toggleExerciseDone(this)">
                            <i class="bi bi-check-lg"></i> Finalizado
                        </button>
                        <button class="btn btn-outline-primary btn-sm me-2" onclick="window.trainJsFunctions.showEditExerciseInWorkoutModal('${ex.exerciseId}')">
                            <i class="bi bi-pencil"></i> Editar
                        </button>
                        <button class="btn btn-outline-danger btn-sm" onclick="window.trainJsFunctions.removeExerciseFromWorkout('${ex.exerciseId}')">
                            <i class="bi bi-trash"></i> Eliminar
                        </button>
                    </div>
                </li>
            `;
        });
        exerciseList.innerHTML = (await Promise.all(exerciseHtmlPromises)).join('');
    };
    const updateTimer = () => {
        if (!workoutStartTime) return;
        const elapsed = Date.now() - workoutStartTime;
        const totalSeconds = Math.floor(elapsed / 1000);
        const hours = Math.floor(totalSeconds / 3600).toString().padStart(2, '0');
        const minutes = Math.floor((totalSeconds % 3600) / 60).toString().padStart(2, '0');
        const seconds = (totalSeconds % 60).toString().padStart(2, '0');

        const timerEl = document.getElementById('workout-timer');
        if (timerEl) {
            timerEl.textContent = `${hours}:${minutes}:${seconds}`;
        }
    };

    const finishWorkout = async () => {
        clearInterval(workoutTimerInterval); // Detener cronómetro

        try {
            // Llama al endpoint que calcula la duración 
            const res = await fetch(`/api/user/workouts/${activeWorkout._id}`, {
                method: 'PATCH',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!res.ok) {
                 const errData = await res.json();
                 throw new Error(errData.error || 'No se pudo finalizar el entrenamiento.');
            }
            
            
            await showAppAlert('¡Entrenamiento finalizado y guardado!');
            resetTrainView();

        } catch (error) {
            
            await showAppAlert(error.message);
           
            workoutTimerInterval = setInterval(updateTimer, 1000);
        }
    };

    const cancelWorkout = async () => {
       
        const confirmed = await showAppConfirm('¿Seguro que quieres cancelar este entrenamiento? No se guardará.');
        if (!confirmed) {
            return;
        }

        clearInterval(workoutTimerInterval); // Detener cronómetro

        try {
            const res = await fetch(`/api/user/workouts/${activeWorkout._id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });
             if (!res.ok) {
                 const errData = await res.json();
                 throw new Error(errData.error || 'No se pudo cancelar el entrenamiento.');
            }

            
            await showAppAlert('Entrenamiento cancelado.');
            resetTrainView();

        } catch (error) {
            await showAppAlert(error.message);
            // Si falla, reanuda el cronómetro
            workoutTimerInterval = setInterval(updateTimer, 1000);
        }
    };

    const toggleExerciseDone = (buttonEl) => {
        const li = buttonEl.closest('li');
        li.classList.toggle('text-decoration-line-through');
        li.classList.toggle('text-muted');
        buttonEl.classList.toggle('btn-success');
        buttonEl.classList.toggle('btn-outline-success');
    };

    const removeExerciseFromWorkout = async (exerciseId) => {
        
        const confirmed = await showAppConfirm('¿Quitar este ejercicio del entrenamiento actual?');
        if (!confirmed) return;

        try {
            const res = await fetch(`/api/user/workouts/${activeWorkout._id}/exercises/${exerciseId}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!res.ok) {
                 const errData = await res.json();
                 throw new Error(errData.error || 'No se pudo quitar el ejercicio.');
            }

            // Actualizar el objeto local y renderizar de nuevo
            activeWorkout.exercises = activeWorkout.exercises.filter(ex => ex.exerciseId !== exerciseId);
            renderActiveWorkout();

        } catch (error) {
            
            await showAppAlert(error.message);
        }
    };

    const resetTrainView = () => {
        activeWorkout = null;
        workoutTimerInterval = null;
        workoutStartTime = 0;
        document.getElementById('active-workout-view').style.display = 'none';
        document.getElementById('start-workout-view').style.display = 'block';

        const timerEl = document.getElementById('workout-timer');
        if(timerEl) timerEl.textContent = '00:00:00';

        // Recargamos las rutinas
        fetchUserRoutines();
    };
    // --- 4. LÓGICA DE GESTIÓN DE RUTINAS ---
    // --- 4.1. Crear Rutina ---
    const showCreateRoutineModal = () => {
        const modalTitle = document.getElementById('trainModalTitle');
        const modalBody = document.getElementById('trainModalBody');
        const modalFooter = document.getElementById('trainModalFooter');

        modalTitle.textContent = 'Crear Nueva Rutina';

        modalBody.innerHTML = `
            <div id="routine-form-message"></div>
            <form id="routine-form">
                <div class="mb-3">
                    <label for="routine-name" class="form-label">Nombre de la Rutina</label>
                    <input type="text" class="form-control" id="routine-name" required>
                </div>
            </form>

            <h5>Ejercicios en la Rutina</h5>
            <ul id="routine-exercise-list" class="list-group list-group-flush mb-3">
                <li class="list-group-item text-muted">Aún no hay ejercicios.</li>
            </ul>
            <div class="d-flex gap-2">
                <button type="button" class="btn btn-outline-success btn-sm" id="routine-add-exercise-btn">
                    <i class="bi bi-plus-circle me-1"></i> Añadir Ejercicio
                </button>
                <button type="button" class="btn btn-outline-info btn-sm" id="routine-duplicate-btn">
                    <i class="bi bi-back me-1"></i> Tomar rutina como base
                </button>
            </div>
        `; 

        modalFooter.innerHTML = `
            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button>
            <button type="button" class="btn btn-primary" id="save-routine-btn">Guardar Rutina</button>
        `;

        // Asignamos eventos a los botones del modal
        document.getElementById('routine-add-exercise-btn').onclick = () => {
            showExerciseCatalogModal(async (exercise) => {
                exerciseSelectModal.hide();

                const exerciseSelectModalElement = document.getElementById('exerciseSelectModal');
                if (exerciseSelectModalElement) {
                     exerciseSelectModalElement.addEventListener('hidden.bs.modal', async () => {
                   
                        if (!trainModal._isShown) {
                            trainModal.show();
                            // Damos tiempo mínimo para renderizar si se acaba de mostrar
                            await new Promise(resolve => setTimeout(resolve, 50));
                        }
                        const details = await showExerciseDetailsForm(exercise.name);
     
                        if (details) {
                            const exerciseData = { ...details, exerciseId: exercise._id, name: exercise.name };
                            addExerciseToRoutineFormList(exerciseData);
                        }

                    }, { once: true });
                } else {
                     console.error("Error: #exerciseSelectModal no encontrado al añadir listener.");
                     
                }
               
            });
        }; 

        document.getElementById('routine-duplicate-btn').onclick = () => {
            // Ocultamos el modal de "Crear"
            trainModal.hide();

            const trainModalElement = document.getElementById('trainModal');

            // Esperamos a que se oculte para mostrar el nuevo modal
            trainModalElement.addEventListener('hidden.bs.modal', () => {
                showDuplicateRoutineModal();
            }, { once: true });
        }; 

        document.getElementById('save-routine-btn').onclick = handleSaveNewRoutine; 

        trainModal.show();
    };

    const handleSaveNewRoutine = async () => {
        const name = document.getElementById('routine-name').value;
        if (!name) {
            document.getElementById('routine-form-message').innerHTML = `<div class="alert alert-warning">Por favor, dale un nombre a la rutina.</div>`;
            return;
        }

        const exercises = getExercisesFromRoutineFormList();

        try {
            const res = await fetch('/api/user/routines', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({ name, exercises })
            });
            if (!res.ok) {
                 const errData = await res.json();
                 throw new Error(errData.error || 'No se pudo guardar la rutina.');
            }

            trainModal.hide();
            fetchUserRoutines(); // Recargar la lista de rutinas en la página principal

        } catch (error) {
             document.getElementById('routine-form-message').innerHTML = `<div class="alert alert-danger">${error.message}</div>`;
        }
    };

    // --- 4.2. Editar Rutina ---
    const showEditRoutineModal = async (routineId) => {
        const modalTitle = document.getElementById('trainModalTitle');
        const modalBody = document.getElementById('trainModalBody');
        const modalFooter = document.getElementById('trainModalFooter');

        modalTitle.textContent = 'Editando Rutina...';
        modalBody.innerHTML = '<div class="spinner-border spinner-border-sm"></div>';
        trainModal.show();

        try {
            const res = await fetch(`/api/routines/${routineId}`, { headers: { 'Authorization': `Bearer ${token}` } });
            if (!res.ok) throw new Error('No se pudo cargar la rutina.');
            const routine = await res.json();

            modalTitle.textContent = `Editar Rutina: ${routine.name}`;
            modalBody.innerHTML = `
                <div id="routine-form-message"></div>
                <form id="routine-form">
                    <input type="hidden" id="routine-id" value="${routine.id}">
                    <div class="mb-3">
                        <label for="routine-name" class="form-label">Nombre de la Rutina</label>
                        <input type="text" class="form-control" id="routine-name" value="${routine.name}" required>
                    </div>
                </form>

                <h5>Ejercicios en la Rutina</h5>
                <ul id="routine-exercise-list" class="list-group list-group-flush mb-3"></ul>
                <button type="button" class="btn btn-outline-success btn-sm" id="routine-add-exercise-btn">
                    <i class="bi bi-plus-circle me-1"></i> Añadir Ejercicio
                </button>
            `;

            modalFooter.innerHTML = `
                <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button>
                <button type="button" class="btn btn-primary" id="update-routine-btn">Actualizar Rutina</button>
            `;

            // Llenar la lista de ejercicios
            const listEl = document.getElementById('routine-exercise-list');
            listEl.innerHTML = ''; 
            if (!routine.exercises || routine.exercises.length === 0) {
                listEl.innerHTML = '<li class="list-group-item text-muted">Aún no hay ejercicios.</li>';
            } else {
                for (const ex of routine.exercises) {
                    const exerciseName = await getExerciseName(ex.exerciseId);
                    addExerciseToRoutineFormList({ ...ex, name: exerciseName });
                }
            }

            // Asignar eventos
            document.getElementById('routine-add-exercise-btn').onclick = () => {
                showExerciseCatalogModal(async (exercise) => {
                    exerciseSelectModal.hide();

                    const exerciseSelectModalElement = document.getElementById('exerciseSelectModal');
                     if (exerciseSelectModalElement) {
                         exerciseSelectModalElement.addEventListener('hidden.bs.modal', async () => {
                           
                            if (!trainModal._isShown) {
                                trainModal.show();
                                await new Promise(resolve => setTimeout(resolve, 50));
                            }
                            const details = await showExerciseDetailsForm(exercise.name);
                            if (details) {
                                const exerciseData = { ...details, exerciseId: exercise._id, name: exercise.name };
                                addExerciseToRoutineFormList(exerciseData);
                            }

                        }, { once: true });
                    } else {
                        console.error("Error: #exerciseSelectModal no encontrado al añadir listener.");
                    }
                });
            };

            document.getElementById('update-routine-btn').onclick = handleUpdateRoutine;

        } catch (error) {
            modalBody.innerHTML = `<div class="alert alert-danger">${error.message}</div>`;
        }
    };

    const handleUpdateRoutine = async () => {
        const name = document.getElementById('routine-name').value;
        const id = document.getElementById('routine-id').value;
        if (!name) {
            document.getElementById('routine-form-message').innerHTML = `<div class="alert alert-warning">Por favor, dale un nombre a la rutina.</div>`;
            return;
        }

        const exercises = getExercisesFromRoutineFormList();

        try {
            const res = await fetch(`/api/user/routines/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({ name, exercises })
            });
            if (!res.ok) {
                 const errData = await res.json();
                 throw new Error(errData.error || 'No se pudo actualizar la rutina.');
            }

            trainModal.hide();
            fetchUserRoutines(); // Recargar la lista

        } catch (error) {
             document.getElementById('routine-form-message').innerHTML = `<div class="alert alert-danger">${error.message}</div>`;
        }
    };


    // --- 4.3. Eliminar Rutina ---
    const handleDeleteRoutine = async (routineId) => {
        const routineName = routineCache[routineId] || (await getRoutineName(routineId));
        
        const confirmed = await showAppConfirm(`¿Seguro que quieres eliminar la rutina "${routineName}"?`);
        if (!confirmed) {
            return;
        }

        try {
             const res = await fetch(`/api/user/routines/${routineId}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!res.ok) {
                 const errData = await res.json();
                 throw new Error(errData.error || 'No se pudo eliminar la rutina.');
            }
            fetchUserRoutines(); // Recargar la lista

        } catch (error) {
            await showAppAlert(error.message);
        }
    };

    const addExerciseToRoutineFormList = (exerciseData) => {
        const listEl = document.getElementById('routine-exercise-list');
        if (!listEl) {
            console.error("Error: Elemento #routine-exercise-list no encontrado en addExerciseToRoutineFormList");
            return;
        }

        const placeholder = listEl.querySelector('.text-muted');
        if (placeholder) {
            placeholder.remove();
        }

        const li = document.createElement('li');
        li.className = 'list-group-item d-flex justify-content-between align-items-center';
        li.dataset.exerciseId = exerciseData.exerciseId;
        li.dataset.weight = exerciseData.weight;
        li.dataset.sets = exerciseData.sets;
        li.dataset.repetitions = exerciseData.repetitions;

        li.innerHTML = `
            <div>
                <strong class="d-block">${exerciseData.name}</strong>
                <small>${exerciseData.sets} series x ${exerciseData.repetitions} reps @ ${exerciseData.weight} kg</small>
            </div>
            <div>
                <button type="button" class="btn btn-outline-danger btn-sm" onclick="this.closest('li').remove()">
                    <i class="bi bi-trash"></i>
                </button>
            </div>
        `;
        listEl.appendChild(li);
    };

    const getExercisesFromRoutineFormList = () => {
        const exercises = [];
        const listItems = document.querySelectorAll('#routine-exercise-list li');
        if (!listItems) return exercises;

        listItems.forEach(li => {
            if (li.dataset && li.dataset.exerciseId) {
                exercises.push({
                    exerciseId: li.dataset.exerciseId,
                    weight: parseFloat(li.dataset.weight),
                    sets: parseInt(li.dataset.sets),
                    repetitions: parseInt(li.dataset.repetitions)
                });
            }
        });
        return exercises;
    };

    const showDuplicateRoutineModal = async () => {
        const modalTitle = document.getElementById('duplicateModalTitle');
        const modalBody = document.getElementById('duplicateModalBody');

        modalTitle.textContent = 'Seleccionar Rutina para Duplicar';
        modalBody.innerHTML = '<div class="spinner-border spinner-border-sm"></div>';

        duplicateRoutineModal.show();

        try {
            // 1. Obtenemos las rutinas del usuario
            const res = await fetch(`/api/users/${currentUserId}/routines`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!res.ok) throw new Error('No se pudieron cargar tus rutinas.');

            const routines = await res.json();

            if (!routines || routines.length === 0) {
                modalBody.innerHTML = '<div class="alert alert-info">No tienes rutinas guardadas para duplicar.</div>';
                return;
            }

            // 2. Construimos la lista de rutinas
            routines.sort((a, b) => a.name.localeCompare(b.name));

            let listHTML = '<div class="list-group">';
            routines.forEach(routine => {
               
                const escapedName = routine.name.replace(/'/g, "\\'");
                listHTML += `
                    <a href="#" class="list-group-item list-group-item-action"
                       onclick="event.preventDefault(); window.trainJsFunctions.handleDuplicateRoutine('${routine.id}', '${escapedName}')">
                        ${routine.name}
                    </a>`;
            });
            listHTML += '</div>';

            modalBody.innerHTML = listHTML;

        } catch (error) {
            modalBody.innerHTML = `<div class="alert alert-danger">${error.message}</div>`;
        }
    };

    const handleDuplicateRoutine = async (routineId, routineName) => {
   
        try {
            const res = await fetch(`/api/user/duplicate/${routineId}`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (!res.ok) {
                 const errData = await res.json();
                 throw new Error(errData.error || 'No se pudo duplicar la rutina.');
            }

            // 3. Éxito
            duplicateRoutineModal.hide(); // Ocultamos el modal de duplicar
            fetchUserRoutines(); // Recargamos la lista principal

        } catch (error) {
           
            await showAppAlert(error.message);
        }
    };

    // --- 5. LÓGICA DE GESTIÓN DE EJERCICIOS 
    const showAddExerciseToWorkoutModal = () => {
        // 1. Show catalog
        showExerciseCatalogModal(async (exercise) => {
            // 2. Hide catalog
            exerciseSelectModal.hide();

            // 3. Wait for hide, then show details (Fix for aria-hidden)
            const exerciseSelectModalElement = document.getElementById('exerciseSelectModal');
            if (exerciseSelectModalElement) {
                exerciseSelectModalElement.addEventListener('hidden.bs.modal', async () => {
                    // 4. Show details form (using the NEW modal)
                    const details = await showExerciseDetailsForm(exercise.name);
                    if (details) {
                        const exerciseData = { ...details, exerciseId: exercise._id };
                        await handleAddExerciseToWorkout(exerciseData);
                    }
                }, { once: true });
            } else {
                 console.error("Error: #exerciseSelectModal no encontrado al añadir listener.");
            }
        });
    };

    const handleAddExerciseToWorkout = async (exerciseData) => {
        try {
            const res = await fetch(`/api/user/workouts/${activeWorkout._id}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify(exerciseData)
            });
            if (!res.ok) {
                 const errData = await res.json();
                 throw new Error(errData.error || 'No se pudo agregar el ejercicio.');
            }

            if(!activeWorkout.exercises) activeWorkout.exercises = [];
            activeWorkout.exercises.push({
                exerciseId: exerciseData.exerciseId,
                weight: exerciseData.weight,
                sets: exerciseData.sets,
                repetitions: exerciseData.repetitions
            });
            renderActiveWorkout();

        } catch (error) {
           
            await showAppAlert(error.message);
        }
    };

    const showEditExerciseInWorkoutModal = async (exerciseId) => {
        const exercise = activeWorkout.exercises.find(ex => ex.exerciseId === exerciseId);
        if (!exercise) return;

        const exerciseName = await getExerciseName(exerciseId);
        // 1. Pedir nuevos detalles, usando los detalles actuales como valor por defecto (
        const details = await showExerciseDetailsForm(exerciseName, exercise);
        if (details) {
            // 2. Llamar al handler
            await handleUpdateExerciseInWorkout(exerciseId, details);
        }
    };
    const handleUpdateExerciseInWorkout = async (exerciseId, exerciseData) => {
        try {
            // Objeto para el body CON exerciseId
             const requestBody = {
                 exerciseId: exerciseId,
                 weight: exerciseData.weight,
                 sets: exerciseData.sets,
                 repetitions: exerciseData.repetitions
             };

            const res = await fetch(`/api/user/workouts/${activeWorkout._id}/exercises/${exerciseId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify(requestBody) // Enviar el objeto completo
            });
             if (!res.ok) {
                 const errData = await res.json();
                 throw new Error(errData.error || `Error ${res.status}: No se pudo actualizar el ejercicio.`);
            }

            // Actualizar localmente y renderizar
            const index = activeWorkout.exercises.findIndex(ex => ex.exerciseId === exerciseId);
            if (index !== -1) {
                activeWorkout.exercises[index] = { ...activeWorkout.exercises[index], ...exerciseData };
            }
            renderActiveWorkout();

        } catch (error) {
             console.error("Error en handleUpdateExerciseInWorkout:", error);
           
             await showAppAlert(error.message);
        }
    };


    // --- 6. LÓGICA DE MODAL REUTILIZABLE ---
    const getRoutineName = async (routineId) => {
        if (routineId === '000000000000000000000000') return "Entrenamiento Libre";
        if (routineCache[routineId]) return routineCache[routineId];
        try {
            const res = await fetch(`/api/routines/${routineId}`, { headers: { 'Authorization': `Bearer ${token}` } });
            if (!res.ok) return "Rutina (ID no encontrado)";
            const routine = await res.json();
            routineCache[routineId] = routine.name;
            return routine.name;
        } catch (e) { return "Rutina (Error)"; }
    };

    const getExerciseName = async (exerciseId) => {
        if (!exerciseId || exerciseId === '000000000000000000000000') {
            return "Ejercicio (ID Inválido)";
        }
        if (exerciseCache[exerciseId]) return exerciseCache[exerciseId];
        try {
            const res = await fetch(`/api/exercises/${exerciseId}`, { headers: { 'Authorization': `Bearer ${token}` } });
            if (!res.ok) return "Ejercicio (ID no encontrado)";
            const exercise = await res.json();
            exerciseCache[exerciseId] = exercise.name;
            return exercise.name;
        } catch (e) { return "Ejercicio (Error)"; }
    };

    const fetchExerciseCatalog = async () => {
        if (exerciseCatalogCache.length > 0) return exerciseCatalogCache;
        try {
            const res = await fetch(`/api/exercises`, { headers: { 'Authorization': `Bearer ${token}` } });
            if (!res.ok) throw new Error('No se pudo cargar el catálogo de ejercicios.');
            exerciseCatalogCache = await res.json();
            if (Array.isArray(exerciseCatalogCache)) {
                exerciseCatalogCache.sort((a,b) => a.name.localeCompare(b.name));
            } else {
                console.warn("La respuesta de /api/exercises no fue un array:", exerciseCatalogCache);
                exerciseCatalogCache = [];
            }
            return exerciseCatalogCache;
        } catch (e) {
            console.error("Error cargando catálogo de ejercicios:", e);
            exerciseCatalogCache = [];
            return [];
        }
    };

    const getYouTubeEmbedUrl = (url) => {
        if (!url) return '';
        const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
        const match = url.match(regExp);
        return (match && match[2].length == 11) ? `https://www.youtube.com/embed/${match[2]}` : '';
    };

    // --- 6.2. Modales de Visualización (Usan trainModal) ---
    const showRoutineExercises = async (routineId) => {
        const modalTitle = document.getElementById('trainModalTitle');
        const modalBody = document.getElementById('trainModalBody');
        const modalFooter = document.getElementById('trainModalFooter');

        modalTitle.textContent = 'Cargando rutina...';
        modalBody.innerHTML = '<div class="spinner-border spinner-border-sm"></div>';
        modalFooter.innerHTML = '<button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cerrar</button>';
        trainModal.show();

        try {
            const res = await fetch(`/api/routines/${routineId}`, { headers: { 'Authorization': `Bearer ${token}` } });
            if (!res.ok) throw new Error('No se pudo cargar la rutina.');
            const routine = await res.json();

            modalTitle.textContent = `Rutina: ${routine.name}`;

            if (!routine.exercises || routine.exercises.length === 0) {
                 modalBody.innerHTML = '<div class="alert alert-info">Esta rutina no tiene ejercicios.</div>';
                 return;
            }

            const exercisePromises = routine.exercises.map(async (ex) => {
                const exerciseName = await getExerciseName(ex.exerciseId);
                return `
                    <li class="list-group-item d-flex justify-content-between align-items-center flex-wrap">
                        <a href="#" class="fw-bold text-decoration-none" onclick="window.trainJsFunctions.showExerciseDetails('${ex.exerciseId}', 'showRoutineExercises', '${routineId}')">
                            ${exerciseName}
                        </a>
                        <span class="badge bg-secondary p-2 mt-1 mt-md-0">
                            ${ex.sets} series x ${ex.repetitions} reps @ ${ex.weight} kg
                        </span>
                    </li>
                `;
            });
            modalBody.innerHTML = `<ul class="list-group list-group-flush">${(await Promise.all(exercisePromises)).join('')}</ul>`;

        } catch (error) {
            modalBody.innerHTML = `<div class="alert alert-danger">${error.message}</div>`;
        }
    };

    const showWorkoutExercises = async (workoutId) => {
        const modalTitle = document.getElementById('trainModalTitle');
        const modalBody = document.getElementById('trainModalBody');
        const modalFooter = document.getElementById('trainModalFooter');

        modalTitle.textContent = 'Cargando entrenamiento...';
        modalBody.innerHTML = '<div class="spinner-border spinner-border-sm"></div>';
        modalFooter.innerHTML = '<button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cerrar</button>';
        trainModal.show();

        try {
            const res = await fetch(`/api/workouts/${workoutId}`, { headers: { 'Authorization': `Bearer ${token}` } });
            if (!res.ok) throw new Error('No se pudo cargar el workout.');
            const workout = await res.json();

            const routineName = await getRoutineName(workout.routineId);
            modalTitle.textContent = `Entrenamiento: ${routineName} (${new Date(workout.date).toLocaleDateString()})`;

            if (!workout.exercises || workout.exercises.length === 0) {
                 modalBody.innerHTML = '<div class="alert alert-info">Este entrenamiento no tiene ejercicios.</div>';
                 return;
            }

            const exercisePromises = workout.exercises.map(async (ex) => {
                const exerciseName = await getExerciseName(ex.exerciseId);
                return `
                    <li class="list-group-item d-flex justify-content-between align-items-center flex-wrap">
                        <a href="#" class="fw-bold text-decoration-none" onclick="window.trainJsFunctions.showExerciseDetails('${ex.exerciseId}', 'showWorkoutExercises', '${workoutId}')">
                            ${exerciseName}
                        </a>
                        <span class="badge bg-secondary p-2 mt-1 mt-md-0">
                            ${ex.sets} series x ${ex.repetitions} reps @ ${ex.weight} kg
                        </span>
                    </li>
                `;
            });
            modalBody.innerHTML = `<ul class="list-group list-group-flush">${(await Promise.all(exercisePromises)).join('')}</ul>`;

        } catch (error) {
            modalBody.innerHTML = `<div class="alert alert-danger">${error.message}</div>`;
        }
    };

    const showExerciseDetails = async (exerciseId, backFunctionName, backId) => {
        const modalTitle = document.getElementById('trainModalTitle');
        const modalBody = document.getElementById('trainModalBody');
        const modalFooter = document.getElementById('trainModalFooter');

        modalTitle.textContent = 'Detalle del Ejercicio';
        modalBody.innerHTML = '<div class="spinner-border spinner-border-sm"></div>';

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

            // Botón "Volver"
            let backButtonHtml = '';
            if (backFunctionName) {
                const backAction = backId ? `window.trainJsFunctions.${backFunctionName}('${backId}')` : 'trainModal.hide()';
                const buttonText = backFunctionName === 'renderActiveWorkout' ? 'Volver al Entrenamiento' : 'Volver';
                backButtonHtml = `<button type="button" class="btn btn-outline-secondary" onclick="${backAction}"><i class="bi bi-arrow-left me-1"></i> ${buttonText}</button>`;
            }

            modalFooter.innerHTML = `
                ${backButtonHtml}
                <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cerrar</button>
            `;

            if (!trainModal._isShown) {
                trainModal.show();
            }

        } catch (error) {
            modalBody.innerHTML = `<div class="alert alert-danger">${error.message}</div>`;
        }
    };

    // --- 6.3. Modales de Formularios ---

    const showExerciseCatalogModal = async (onSelectCallback) => {
        const listContainer = document.getElementById('exercise-catalog-list');
        const searchInput = document.getElementById('exercise-search-input');

        listContainer.innerHTML = '<div class="spinner-border spinner-border-sm"></div>';
        // Función para renderizar la lista filtrada
        const renderList = (filter = "") => {
             // Asegurarnos que exerciseCatalogCache es un array
            if (!Array.isArray(exerciseCatalogCache)) {
                console.error("exerciseCatalogCache no es un array:", exerciseCatalogCache);
                listContainer.innerHTML = '<div class="list-group-item text-danger">Error al cargar ejercicios.</div>';
                return;
            }

            listContainer.innerHTML = ''; // Limpiar antes de renderizar
            const filtered = exerciseCatalogCache.filter(ex => ex.name.toLowerCase().includes(filter.toLowerCase()));

            if (filtered.length === 0) {
                listContainer.innerHTML = '<div class="list-group-item">No se encontraron ejercicios.</div>';
                return;
            }

            filtered.forEach(exercise => {
                const item = document.createElement('a');
                item.href = '#';
                item.className = 'list-group-item list-group-item-action';
                item.textContent = exercise.name;
                item.onclick = (e) => {
                    e.preventDefault();
                    onSelectCallback(exercise);
                };
                listContainer.appendChild(item);
            });
        };

        searchInput.value = '';
        searchInput.oninput = () => renderList(searchInput.value);

        // Carga el catálogo si aún no está cargado
        if (exerciseCatalogCache.length === 0) {
            await fetchExerciseCatalog();
        }
        renderList(); 

        exerciseSelectModal.show();
    };


    const showExerciseDetailsForm = (exerciseName = 'Ejercicio', defaults = { weight: 10, sets: 3, repetitions: 10 }) => {
        return new Promise((resolve) => {
            const modalTitle = document.getElementById('exerciseDetailsModalTitle');
            const modalBody = document.getElementById('exerciseDetailsModalBody');
            const modalFooter = document.getElementById('exerciseDetailsModalFooter');
            const modalElement = document.getElementById('exerciseDetailsModal'); 

            modalTitle.textContent = `Detalles para: ${exerciseName}`;
            modalBody.innerHTML = `
                <form id="exercise-details-form">
                    <div class="mb-3">
                        <label for="ex-details-weight" class="form-label">Peso (kg)</label>
                        <input type="number" class="form-control" id="ex-details-weight" value="${defaults.weight}" step="0.5" min="0" required>
                    </div>
                    <div class="mb-3">
                        <label for="ex-details-sets" class="form-label">Series (Sets)</label>
                        <input type="number" class="form-control" id="ex-details-sets" value="${defaults.sets}" min="1" required>
                    </div>
                    <div class="mb-3">
                        <label for="ex-details-repetitions" class="form-label">Repeticiones</label>
                        <input type="number" class="form-control" id="ex-details-repetitions" value="${defaults.repetitions}" min="1" required>
                    </div>
                </form>
            `;

            modalFooter.innerHTML = `
                <button type="button" class="btn btn-secondary" id="cancel-ex-details-btn">Cancelar</button>
                <button type="button" class="btn btn-primary" id="save-ex-details-btn">Guardar Ejercicio</button>
            `;

            const saveBtn = document.getElementById('save-ex-details-btn');
            const cancelBtn = document.getElementById('cancel-ex-details-btn');

            const onSave = () => {
                const details = {
                    weight: parseFloat(document.getElementById('ex-details-weight').value) || 0,
                    sets: parseInt(document.getElementById('ex-details-sets').value) || 1,
                    repetitions: parseInt(document.getElementById('ex-details-repetitions').value) || 1
                };
                cleanupAndResolve(details);
            };

            const onCancel = () => {
                cleanupAndResolve(null);
            };

            // Listener para limpiar cuando el modal se oculta (por cualquier razón)
            const onHidden = () => {
                 saveBtn.removeEventListener('click', onSave);
                 cancelBtn.removeEventListener('click', onCancel);
                 modalElement.removeEventListener('hidden.bs.modal', onHidden);
                
            };

            // Función para remover listeners, ocultar modal y resolver la promesa
            const cleanupAndResolve = (value) => {
                // Removemos el listener 'hidden' para evitar que se ejecute si cerramos por botón
                modalElement.removeEventListener('hidden.bs.modal', onHidden);
                saveBtn.removeEventListener('click', onSave);
                cancelBtn.removeEventListener('click', onCancel);
                exerciseDetailsModal.hide(); // Ocultamos ESTE modal
                resolve(value);
            };

            saveBtn.addEventListener('click', onSave, { once: true });
            cancelBtn.addEventListener('click', onCancel, { once: true });
            modalElement.addEventListener('hidden.bs.modal', onHidden, { once: true });


            exerciseDetailsModal.show(); 
        });
    };
    // --- 7. EXPORTAR FUNCIONES GLOBALES ---
    window.trainJsFunctions = {
       
        startWorkout,
        toggleExerciseDone,
        removeExerciseFromWorkout,
        showAddExerciseToWorkoutModal,
        showEditExerciseInWorkoutModal,
        renderActiveWorkout, // Para el botón "Volver" de showExerciseDetails
       
        showCreateRoutineModal,
        showEditRoutineModal,
        handleDeleteRoutine,
        showRoutineExercises,

        showWorkoutExercises, // Para Admin
        showExerciseDetails,

        handleDuplicateRoutine
    };

    /**
     * Muestra un modal de alerta de Bootstrap dinámico.
     * Retorna una promesa que se resuelve cuando el modal se cierra.
     * @param {string} message El mensaje a mostrar.
     * @returns {Promise<void>}
     */
    const showAppAlert = (message) => {
        return new Promise((resolve) => {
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
                resolve(); // Resuelve la promesa aquí
            }, { once: true });
            
            appAlertModal.show();
        });
    };

    /**
     * Muestra un modal de confirmación de Bootstrap dinámico.
     * Retorna una promesa que se resuelve a 'true' si se confirma, o 'false' si se cancela.
     * @param {string} message El mensaje de confirmación.
     * @returns {Promise<boolean>}
     */
    const showAppConfirm = (message) => {
        return new Promise((resolve) => {
            let resolved = false; // Flag para evitar doble resolución
            const modalElement = document.createElement('div');
            modalElement.classList.add('modal', 'fade');
            modalElement.setAttribute('tabindex', '-1');
            modalElement.setAttribute('aria-hidden', 'true');

            modalElement.innerHTML = `
                <div class="modal-dialog modal-dialog-centered">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">Confirmar Acción</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Cancelar"></button>
                        </div>
                        <div class="modal-body">
                            <p>${message}</p>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" id="confirm-cancel-btn">Cancelar</button>
                            <button type="button" class="btn btn-danger" id="confirm-ok-btn">Confirmar</button> 
                        </div>
                    </div>
                </div>
            `;

            document.body.appendChild(modalElement);
            const appConfirmModal = new bootstrap.Modal(modalElement, {
                backdrop: 'static', // Evita que se cierre al hacer clic afuera
                keyboard: false // Evita que se cierre con 'Esc'
            });

            const confirmBtn = modalElement.querySelector('#confirm-ok-btn');
            const cancelBtn = modalElement.querySelector('#confirm-cancel-btn');
            const closeBtn = modalElement.querySelector('.btn-close');

            const doResolve = (value) => {
                if (!resolved) {
                    resolved = true;
                    appConfirmModal.hide();
                    resolve(value);
                }
            };

            confirmBtn.addEventListener('click', () => doResolve(true), { once: true });
            cancelBtn.addEventListener('click', () => doResolve(false), { once: true });
            closeBtn.addEventListener('click', () => doResolve(false), { once: true });

            modalElement.addEventListener('hidden.bs.modal', () => {
                doResolve(false); // Resuelve a false si se cierra de otra manera
                if (document.body.contains(modalElement)) {
                    document.body.removeChild(modalElement);
                }
            }, { once: true });

            appConfirmModal.show();
        });
    };
    fetchUserRoleAndRender();
});