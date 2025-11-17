document.addEventListener('DOMContentLoaded', () => {
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = '/login';
        return;
    }

    let userRole = '';
    const mainContainer = document.querySelector('main');
    let exerciseFormModal; 

    const fetchUserRoleAndRender = async () => {
        // Obtenemos la referencia al contenedor principal del <main>
        const mainContainer = document.querySelector('main');
        // El spinner inicial está dentro del #exercises-page-container que se crea DESPUÉS si hay perfil.
        // Por eso, limpiamos mainContainer directamente si no hay perfil.

        try {
            const userResponse = await fetch('/api/users/me', { headers: { 'Authorization': `Bearer ${token}` } });
            if (!userResponse.ok) throw new Error('Error de autenticación');
            const userData = await userResponse.json();
            userRole = userData.role;

            if (userRole === 'user') {
                const profileResponse = await fetch('/api/user/profiles/me', { headers: { 'Authorization': `Bearer ${token}` } });
                if (!profileResponse.ok && (profileResponse.status === 404 || profileResponse.status === 400)) {
                    // No tiene perfil, mostrar mensaje y detener
                    // Limpiamos el contenedor principal ANTES de mostrar el mensaje
                    mainContainer.innerHTML = `
                        <div class="container mt-5 text-center alert alert-warning">
                            <i class="bi bi-exclamation-triangle-fill fs-3 mb-2"></i>
                            <p class="mb-0">Parece que no tienes un perfil creado.</p>
                            <p>Por favor, crea uno <a href="/profile" class="alert-link">aquí</a> para ver los ejercicios.</p>
                        </div>
                    `;
                    return; // Detiene la ejecución para no cargar el resto
                } else if (!profileResponse.ok) {
                    // Otro error al buscar perfil
                    throw new Error('No se pudo verificar el perfil de usuario.');
                }
            }

            // Si es admin o es user CON perfil, renderiza normal
            // El spinner original se reemplazará por el contenido de renderExercisePageLayout
            renderExercisePageLayout();
            initializeEventListeners();
            fetchExercises();

        } catch (error) {
            console.error('Error en exercises.js:', error);
            mainContainer.innerHTML = ''; // Limpia spinner si lo hubiera

            if (error.message.includes('autenticación') || error.message.includes('perfil')) {
                 localStorage.removeItem('token');
                 window.location.href = '/login';
            } else {
                 mainContainer.innerHTML = `<div class="alert alert-danger">Error al cargar la página de ejercicios: ${error.message}</div>`;
            }
        }
    };

    const renderExercisePageLayout = () => {
        const createButtonHTML = userRole === 'admin' ? `
            <div class="text-end mb-3">
                <button id="add-exercise-btn" class="btn btn-success" data-bs-toggle="modal" data-bs-target="#exerciseFormModal">
                    <i class="bi bi-plus-circle-fill me-2"></i>Agregar Ejercicio
                </button>
            </div>
        ` : '';

        mainContainer.innerHTML = `
            <div class="container mt-4">
                <div class="d-flex justify-content-between align-items-center mb-4">
                    <h2>Biblioteca de Ejercicios</h2>
                </div>
                
                <div class="accordion mb-4" id="filterAccordion">
                    <div class="accordion-item">
                        <h2 class="accordion-header"><button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#collapseOne"><i class="bi bi-funnel-fill me-2"></i> Filtros</button></h2>
                        <div id="collapseOne" class="accordion-collapse collapse" data-bs-parent="#filterAccordion">
                            <div class="accordion-body">
                                <form id="filterForm">
                                     <div class="row g-3">
                                        <div class="col-md-6"><label for="filterName" class="form-label">Nombre del Ejercicio</label><input type="text" class="form-control" id="filterName" placeholder="Ej: Press de Banca"></div>
                                        <div class="col-md-6"><label for="filterDifficulty" class="form-label">Dificultad</label><select id="filterDifficulty" class="form-select"><option value="">Todas</option><option value="Principiante">Principiante</option><option value="Intermedio">Intermedio</option><option value="Avanzado">Avanzado</option></select></div>
                                        <div class="col-md-6"><label for="filterCategory" class="form-label">Categoría</label><select id="filterCategory" class="form-select"><option value="">Todas</option><option value="Fuerza">Fuerza</option><option value="Cardio">Cardio</option><option value="Flexibilidad">Flexibilidad</option><option value="Calistenia">Calistenia</option></select></div>
                                        <div class="col-md-6"><label for="filterMuscleGroup" class="form-label">Grupo Muscular</label><select id="filterMuscleGroup" class="form-select"><option value="">Todos</option><option value="Pecho">Pecho</option><option value="Espalda">Espalda</option><option value="Piernas">Piernas</option><option value="Hombros">Hombros</option><option value="Brazos">Brazos</option><option value="Abdomen">Abdomen</option></select></div>
                                    </div>
                                    <div class="mt-3 d-flex justify-content-end gap-2">
                                        <button type="button" id="clear-filters-btn" class="btn btn-outline-secondary">Borrar Filtros</button>
                                        <button type="submit" class="btn btn-primary">Aplicar Filtros</button>
                                    </div>
                                    </form>
                            </div>
                        </div>
                    </div>
                </div>

                ${createButtonHTML}

                <div id="exercises-list" class="list-group"></div>
                <div id="loading-spinner" class="text-center mt-5" style="display: none;"><div class="spinner-border"></div></div>
            </div>

            <div class="modal fade" id="exerciseDetailModal" tabindex="-1"><div class="modal-dialog modal-lg modal-dialog-centered"><div class="modal-content"><div class="modal-header"><h5 class="modal-title">Detalles del Ejercicio</h5><button type="button" class="btn-close" data-bs-dismiss="modal"></button></div><div class="modal-body"><div class="text-center mb-3"><img id="modal-img" src="" class="img-fluid rounded" alt="Imagen del ejercicio" style="max-height: 300px;"></div><h3 id="modal-name" class="text-center"></h3><p id="modal-description"></p><ul class="list-group list-group-flush mb-3"><li class="list-group-item"><strong>Categoría:</strong> <span id="modal-category"></span></li><li class="list-group-item"><strong>Grupo Muscular:</strong> <span id="modal-muscleGroup"></span></li><li class="list-group-item"><strong>Dificultad:</strong> <span id="modal-difficultyLevel"></span></li></ul><h4>Instrucciones</h4><div class="ratio ratio-16x9"><iframe id="modal-instruction-video" src="" title="Video de YouTube" allowfullscreen></iframe></div></div><div class="modal-footer"><button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cerrar</button></div></div></div></div>
            
            <div class="modal fade" id="exerciseFormModal" tabindex="-1"><div class="modal-dialog modal-lg"><div class="modal-content"><div class="modal-header"><h5 class="modal-title" id="exerciseFormModalLabel"></h5><button type="button" class="btn-close" data-bs-dismiss="modal"></button></div><div class="modal-body"><form id="exercise-form"><input type="hidden" id="exercise-id"><div class="mb-3"><label for="exercise-name" class="form-label">Nombre</label><input type="text" class="form-control" id="exercise-name" required></div><div class="mb-3"><label for="exercise-description" class="form-label">Descripción</label><textarea class="form-control" id="exercise-description" rows="3" required></textarea></div><div class="row"><div class="col-md-6 mb-3"><label for="exercise-category" class="form-label">Categoría</label><select class="form-select" id="exercise-category" required><option value="">Seleccionar...</option><option>Fuerza</option><option>Cardio</option><option>Flexibilidad</option><option>Calistenia</option></select></div><div class="col-md-6 mb-3"><label for="exercise-muscleGroup" class="form-label">Grupo Muscular</label><select class="form-select" id="exercise-muscleGroup" required><option value="">Seleccionar...</option><option>Pecho</option><option>Espalda</option><option>Piernas</option><option>Hombros</option><option>Brazos</option><option>Abdomen</option></select></div></div><div class="mb-3"><label for="exercise-difficultyLevel" class="form-label">Dificultad</label><select class="form-select" id="exercise-difficultyLevel" required><option value="">Seleccionar...</option><option>Principiante</option><option>Intermedio</option><option>Avanzado</option></select></div><div class="mb-3"><label for="exercise-instruction" class="form-label">Instrucción (URL de Video)</label><input type="url" class="form-control" id="exercise-instruction" required></div><div class="mb-3"><label for="exercise-demonstrativeImage" class="form-label">Imagen Demostrativa (URL)</label><input type="url" class="form-control" id="exercise-demonstrativeImage" required></div></form></div><div class="modal-footer"><button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button><button type="submit" form="exercise-form" class="btn btn-primary">Guardar Cambios</button></div></div></div></div>
        `;
    };

    const initializeEventListeners = () => {
        const modalElement = document.getElementById('exerciseFormModal');
        if (modalElement) {
            exerciseFormModal = new bootstrap.Modal(modalElement);
            document.getElementById('add-exercise-btn')?.addEventListener('click', handleOpenCreateModal);
            document.getElementById('exercise-form')?.addEventListener('submit', handleFormSubmit);
        }

        const filterForm = document.getElementById('filterForm');
        
        filterForm.addEventListener('submit', (event) => {
            event.preventDefault(); 
            fetchExercises();
        });

        document.getElementById('clear-filters-btn').addEventListener('click', () => {
            filterForm.reset(); 
            fetchExercises(); 
        });

        document.getElementById('exerciseDetailModal').addEventListener('hidden.bs.modal', () => {
            document.getElementById('modal-instruction-video').src = '';
        });
    };

    const handleOpenCreateModal = () => {
        document.getElementById('exerciseFormModalLabel').textContent = 'Crear Nuevo Ejercicio';
        document.getElementById('exercise-form').reset();
        document.getElementById('exercise-id').value = '';
    };

    const handleOpenEditModal = async (exerciseId) => {
        document.getElementById('exerciseFormModalLabel').textContent = 'Editar Ejercicio';
        document.getElementById('exercise-form').reset();
        try {
            const res = await fetch(`/api/exercises/${exerciseId}`, { headers: { 'Authorization': `Bearer ${token}` } });
            if (!res.ok) throw new Error('No se pudo cargar el ejercicio para editar.');
            const exercise = await res.json();
            document.getElementById('exercise-id').value = exercise._id;
            document.getElementById('exercise-name').value = exercise.name;
            document.getElementById('exercise-description').value = exercise.description;
            document.getElementById('exercise-category').value = exercise.category;
            document.getElementById('exercise-muscleGroup').value = exercise.muscleGroup;
            document.getElementById('exercise-difficultyLevel').value = exercise.difficultyLevel;
            document.getElementById('exercise-instruction').value = exercise.instruction;
            document.getElementById('exercise-demonstrativeImage').value = exercise.demonstrativeImage;
            exerciseFormModal.show();
        } catch (error) {
            await showAppAlert(error.message);
        }
    };

    const handleFormSubmit = async (event) => {
        event.preventDefault();
        const exerciseId = document.getElementById('exercise-id').value;
        const isEditing = !!exerciseId;
        const exerciseData = {
            name: document.getElementById('exercise-name').value,
            description: document.getElementById('exercise-description').value,
            category: document.getElementById('exercise-category').value,
            muscleGroup: document.getElementById('exercise-muscleGroup').value,
            difficultyLevel: document.getElementById('exercise-difficultyLevel').value,
            instruction: document.getElementById('exercise-instruction').value,
            demonstrativeImage: document.getElementById('exercise-demonstrativeImage').value,
        };
        const url = isEditing ? `/api/admin/exercises/${exerciseId}` : '/api/admin/exercises';
        const method = isEditing ? 'PUT' : 'POST';
        try {
            const response = await fetch(url, {
                method: method,
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify(exerciseData)
            });
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Ocurrió un error.');
            }
            exerciseFormModal.hide();
            document.getElementById('filterForm').reset();
            fetchExercises();
        } catch (error) {
            await showAppAlert(`Error al guardar: ${error.message}`);
        }
    };

    const handleDeleteClick = async (exerciseId) => {
        const confirmed = await showAppConfirm('¿Estás seguro de que quieres eliminar este ejercicio?');
        if (confirmed) {
            try {
                const response = await fetch(`/api/admin/exercises/${exerciseId}`, {
                    method: 'DELETE',
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if (!response.ok) throw new Error('No se pudo eliminar el ejercicio.');
                fetchExercises();
            } catch (error) {
                await showAppAlert(error.message);
            }
        }
    };
    
    const fetchExercises = async () => {
        const loadingSpinner = document.getElementById('loading-spinner');
        const exercisesList = document.getElementById('exercises-list');
        loadingSpinner.style.display = 'block';
        exercisesList.innerHTML = '';
        const params = new URLSearchParams();
        const name = document.getElementById('filterName').value;
        const category = document.getElementById('filterCategory').value;
        const muscleGroup = document.getElementById('filterMuscleGroup').value;
        const difficulty = document.getElementById('filterDifficulty').value;
        if (name) params.append('name', name);
        if (category) params.append('category', category);
        if (muscleGroup) params.append('muscleGroup', muscleGroup);
        if (difficulty) params.append('difficultyLevel', difficulty);
        const url = `/api/exercises?${params.toString()}`;
        try {
            const response = await fetch(url, { headers: { 'Authorization': `Bearer ${token}` } });
            if (!response.ok) throw new Error('Error al obtener los ejercicios');
            const exercises = await response.json();
            renderExercisesList(exercises || []);
        } catch (error) {
            console.error(error);
            exercisesList.innerHTML = `<div class="alert alert-danger">No se pudieron cargar los ejercicios.</div>`;
        } finally {
            loadingSpinner.style.display = 'none';
        }
    };
    
    const renderExercisesList = (exercises) => {
        const exercisesList = document.getElementById('exercises-list');
        exercisesList.innerHTML = '';
        if (!exercises || exercises.length === 0) {
            exercisesList.innerHTML = `<div class="alert alert-info">No se encontraron ejercicios con los filtros seleccionados.</div>`;
            return;
        }
        exercises.sort((a, b) => a.name.localeCompare(b.name));
        exercises.forEach(exercise => {
            const adminButtons = userRole === 'admin' ? `
                <div class="admin-buttons">
                    <button class="btn btn-sm btn-outline-primary edit-btn" data-id="${exercise._id}"><i class="bi bi-pencil-fill"></i> Editar</button>
                    <button class="btn btn-sm btn-outline-danger delete-btn ms-2" data-id="${exercise._id}"><i class="bi bi-trash-fill"></i> Eliminar</button>
                </div>` : '';
            const exerciseItem = document.createElement('div');
            exerciseItem.className = 'list-group-item d-flex justify-content-between align-items-center';
            exerciseItem.innerHTML = `<div class="exercise-info" style="cursor: pointer;"><h5 class="mb-1">${exercise.name}</h5><p class="mb-1 text-muted">${exercise.muscleGroup} - ${exercise.difficultyLevel}</p></div>${adminButtons}`;
            exerciseItem.querySelector('.exercise-info').addEventListener('click', () => showExerciseDetails(exercise._id));
            if (userRole === 'admin') {
                exerciseItem.querySelector('.edit-btn').addEventListener('click', (e) => { e.stopPropagation(); handleOpenEditModal(exercise._id); });
                exerciseItem.querySelector('.delete-btn').addEventListener('click', (e) => { e.stopPropagation(); handleDeleteClick(exercise._id); });
            }
            exercisesList.appendChild(exerciseItem);
        });
    };

    const showExerciseDetails = async (id) => {
        const detailModal = new bootstrap.Modal(document.getElementById('exerciseDetailModal'));
        try {
            const response = await fetch(`/api/exercises/${id}`, { headers: { 'Authorization': `Bearer ${token}` } });
            if (!response.ok) throw new Error('No se pudo cargar el detalle del ejercicio.');
            const exercise = await response.json();
            populateExerciseModal(exercise);
            detailModal.show();
        } catch (error) {
            console.error(error);
            await showAppAlert(error.message);
        }
    };
    
    const getYouTubeEmbedUrl = (url) => {
        if (!url) return '';
        const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
        const match = url.match(regExp);
        return (match && match[2].length == 11) ? `https://www.youtube.com/embed/${match[2]}` : '';
    };

    const populateExerciseModal = (exercise) => {
        document.getElementById('modal-name').textContent = exercise.name;
        document.getElementById('modal-img').src = exercise.demonstrativeImage || 'https://via.placeholder.com/400x225.png?text=Sin+Imagen';
        document.getElementById('modal-description').textContent = exercise.description;
        document.getElementById('modal-category').textContent = exercise.category;
        document.getElementById('modal-muscleGroup').textContent = exercise.muscleGroup;
        document.getElementById('modal-difficultyLevel').textContent = exercise.difficultyLevel;
        const videoContainer = document.getElementById('modal-instruction-video');
        const embedUrl = getYouTubeEmbedUrl(exercise.instruction);
        videoContainer.style.display = embedUrl ? 'block' : 'none';
        videoContainer.src = embedUrl;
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