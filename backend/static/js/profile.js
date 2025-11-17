document.addEventListener('DOMContentLoaded', function() {
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = '/login';
        return;
    }

    const mainContainer = document.querySelector('main');

    // --- 1. FUNCIÓN PRINCIPAL: OBTIENE ROL Y RENDERIZA LA PÁGINA ---
    const fetchUserDataAndRender = async () => {
        try {
            const response = await fetch('/api/users/me', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!response.ok) throw new Error('AuthenticationError');

            const user = await response.json();

            if (user.role === 'admin') {
                renderAdminProfilePage();
                initializeAdminEventListeners();
                loadTotalProfilesMetric(); // Carga la métrica al iniciar
            } else {
                renderUserProfilePage();
                initializeUserProfileLogic();
            }
        } catch (error) {
            console.error('Error:', error.message);
            if (error.message === 'AuthenticationError') {
                localStorage.removeItem('token');
                window.location.href = '/login';
            }
        }
    };

    // --- 2. VISTA Y LÓGICA PARA EL ROL "ADMIN" ---

    // 2.1. Dibuja el layout del panel de administrador
    const renderAdminProfilePage = () => {
        mainContainer.innerHTML = `
            <div class="container mt-4">
                <div class="d-flex justify-content-between align-items-center mb-4">
<h1 class="text-center w-100">Panel de Perfiles</h1>                    
                </div>

<div class="row justify-content-center">
                    <div class="col-md-4">
                        <div class="card text-center text-white bg-primary mb-3">
                            <div class="card-body">
                                <h5 class="card-title">Perfiles Totales</h5>
                                <p class="card-text fs-1" id="total-profiles-metric">
                                    <span class="spinner-border spinner-border-sm"></span>
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                <hr class="my-4">

                <h3>Buscar Perfiles de Usuario</h3>
                <div class="accordion" id="filterAccordion">
                    <div class="accordion-item">
                        <h2 class="accordion-header">
                            <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#collapseOne">
                                <i class="bi bi-funnel-fill me-2"></i> Filtros de Búsqueda (Opcionales)
                            </button>
                        </h2>
                        <div id="collapseOne" class="accordion-collapse collapse" data-bs-parent="#filterAccordion">
                            <div class="accordion-body">
                                <form id="profile-filter-form">
                                    <div class="row g-3">
                                        <div class="col-md-4"><label for="filterGender" class="form-label">Género</label><select id="filterGender" class="form-select"><option value="">Todos</option><option>Masculino</option><option>Femenino</option><option>Otro</option></select></div>
                                        <div class="col-md-4"><label for="filterGoal" class="form-label">Objetivo</label><select id="filterGoal" class="form-select"><option value="">Todos</option><option>Perder peso</option><option>Ganar masa muscular</option><option>Mantenerse en forma</option></select></div>
                                        <div class="col-md-4"><label for="filterExperience" class="form-label">Experiencia</label><select id="filterExperience" class="form-select"><option value="">Todos</option><option>Principiante</option><option>Intermedio</option><option>Avanzado</option></select></div>
                                    </div>
                                    <div class="mt-3 d-flex justify-content-end gap-2">
                                        <button type="button" id="clear-profile-filters-btn" class="btn btn-outline-secondary">Limpiar</button>
                                        <button type="submit" class="btn btn-primary">Buscar Perfiles</button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    </div>
                </div>

                <div id="profiles-list-container" class="mt-4">
                    <p class="text-muted">Use el botón "Buscar Perfiles" para mostrar los resultados.</p>
                </div>
            </div>
        `;
    };

    // 2.2. Inicializa los listeners para los botones del admin
    const initializeAdminEventListeners = () => {
        
        const filterForm = document.getElementById('profile-filter-form');
        filterForm.addEventListener('submit', (e) => {
            e.preventDefault();
            fetchAllProfiles();
        });

        document.getElementById('clear-profile-filters-btn').addEventListener('click', () => {
            filterForm.reset();
            fetchAllProfiles();
        });
    };

    // 2.3. Llama a la API para obtener la métrica de perfiles totales
    const loadTotalProfilesMetric = async () => {
        const metricElement = document.getElementById('total-profiles-metric');
        try {
            const response = await fetch('/api/admin/metrics/total-profile', { headers: { 'Authorization': `Bearer ${token}` } });
            if (!response.ok) throw new Error('No se pudo cargar la métrica.');
            const total = await response.json();
            metricElement.textContent = total;
        } catch (error) {
            metricElement.textContent = 'Error';
            console.error(error);
        }
    };

    // 2.4. Llama a la API para buscar perfiles con filtros
    const fetchAllProfiles = async () => {
        const listContainer = document.getElementById('profiles-list-container');
        listContainer.innerHTML = '<div class="text-center"><div class="spinner-border"></div></div>';

        const params = new URLSearchParams();
        const gender = document.getElementById('filterGender').value;
        const goal = document.getElementById('filterGoal').value;
        const experience = document.getElementById('filterExperience').value;

        if (gender) params.append('gender', gender);
        if (goal) params.append('goal', goal);
        if (experience) params.append('experienceLevel', experience);

        try {
            const response = await fetch(`/api/admin/profiles?${params.toString()}`, { headers: { 'Authorization': `Bearer ${token}` } });
            if (!response.ok) throw new Error('No se pudieron obtener los perfiles.');
            const profiles = await response.json();
            renderProfilesList(profiles || []);
        } catch (error) {
            listContainer.innerHTML = `<div class="alert alert-danger">${error.message}</div>`;
        }
    };

    // 2.5. Dibuja la lista de perfiles encontrados
    const renderProfilesList = (profiles) => {
        const listContainer = document.getElementById('profiles-list-container');
        if (profiles.length === 0) {
            listContainer.innerHTML = '<div class="alert alert-info">No se encontraron perfiles con los filtros seleccionados.</div>';
            return;
        }

        let tableHTML = '<div class="table-responsive"><table class="table table-striped table-hover"><thead><tr><th>Teléfono</th><th>Género</th><th>Objetivo</th><th>Experiencia</th><th>Fecha de Nac.</th></tr></thead><tbody>';
        profiles.forEach(profile => {
            const birthDate = new Date(profile.birthDate).toLocaleDateString('es-ES', {
                year: 'numeric', month: '2-digit', day: '2-digit'
            });

            tableHTML += `
                <tr>
                    <td>${profile.phone || 'N/A'}</td>
                    <td>${profile.gender || 'N/A'}</td>
                    <td>${profile.goal || 'N/A'}</td>
                    <td>${profile.experienceLevel || 'N/A'}</td>
                    <td>${birthDate}</td>
                </tr>
            `;
        });
        tableHTML += '</tbody></table></div>';
        listContainer.innerHTML = tableHTML;
    };


    // --- 3. VISTA Y LÓGICA PARA EL ROL "USER" ---
    const renderUserProfilePage = () => {
        mainContainer.innerHTML = `
            <div class="container mt-5">
                <div id="message-container"></div>
                <div id="no-profile-view" class="text-center" style="display: none;">
                    <h2>Bienvenido</h2>
                    <p>Parece que aún no has creado tu perfil. ¡Créalo para empezar a usar la app!</p>
                    <button id="show-create-profile-modal-btn" class="btn btn-primary" data-bs-toggle="modal" data-bs-target="#createProfileModal"><i class="bi bi-plus-circle me-2"></i>Crear Perfil</button>
                </div>
                <div id="profile-view" style="display: none;">
                    <h2 class="mb-4">Mi Perfil</h2>
                    <form id="updateProfileForm">
                        <div class="mb-3"><label for="phone" class="form-label"><strong>Teléfono:</strong></label><input type="tel" class="form-control" id="phone" name="phone"></div>
                        <div class="mb-3"><label for="birthDate" class="form-label"><strong>Fecha de Nacimiento:</strong></label><input type="date" class="form-control" id="birthDate" name="birthDate"></div>
                        <div class="mb-3"><label for="weight" class="form-label"><strong>Peso (kg):</strong> <span id="weightValue"></span></label><input type="range" class="form-range" id="weight" name="weight" min="30" max="200" step="0.5"></div>
                        <div class="mb-3"><label for="height" class="form-label"><strong>Altura (cm):</strong> <span id="heightValue"></span></label><input type="range" class="form-range" id="height" name="height" min="100" max="250" step="1"></div>
                        <div class="mb-3"><label for="gender" class="form-label"><strong>Género:</strong></label><select class="form-select" id="gender" name="gender"><option value="Masculino">Masculino</option><option value="Femenino">Femenino</option><option value="Otro">Otro</option><option value="Prefiero no decirlo">Prefiero no decirlo</option></select></div>
                        <div class="mb-3"><label for="experienceLevel" class="form-label"><strong>Nivel de Experiencia:</strong></label><select class="form-select" id="experienceLevel" name="experienceLevel"><option value="Principiante">Principiante</option><option value="Intermedio">Intermedio</option><option value="Avanzado">Avanzado</option></select></div>
                        <div class="mb-3"><label for="goal" class="form-label"><strong>Objetivo:</strong></label><select class="form-select" id="goal" name="goal"><option value="Perder peso">Perder peso</option><option value="Ganar masa muscular">Ganar masa muscular</option><option value="Mantenerse en forma">Mantenerse en forma</option><option value="Mejorar resistencia">Mejorar resistencia</option></select></div>
                        <button type="submit" id="updateProfileBtn" class="btn btn-success" disabled><i class="bi bi-check-circle me-2"></i>Guardar Cambios</button>
                    </form>
                    <hr class="my-4">
                    <div class="d-flex justify-content-end">
                         <button id="deleteProfileBtn" class="btn btn-danger"><i class="bi bi-trash me-2"></i>Eliminar Perfil</button>
                    </div>
                </div>
            </div>
            <div class="modal fade" id="createProfileModal" tabindex="-1">
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header"><h5 class="modal-title" id="createProfileModalLabel">Crear Mi Perfil</h5><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button></div>
                        <div class="modal-body">
                            <div id="modal-message-container"></div>
                            <form id="createProfileForm">
                                <div class="mb-3"><label for="modal-phone" class="form-label">Teléfono</label><input type="tel" class="form-control" id="modal-phone" required></div>
                                <div class="mb-3"><label for="modal-birthDate" class="form-label">Fecha de Nacimiento</label><input type="date" class="form-control" id="modal-birthDate" required></div>
                                <div class="mb-3"><label for="modal-weight" class="form-label">Peso (kg): <span id="modal-weightValue">70</span></label><input type="range" class="form-range" id="modal-weight" min="30" max="200" step="0.5" value="70"></div>
                                <div class="mb-3"><label for="modal-height" class="form-label">Altura (cm): <span id="modal-heightValue">170</span></label><input type="range" class="form-range" id="modal-height" min="100" max="250" step="1" value="170"></div>
                                <div class="mb-3"><label for="modal-gender" class="form-label">Género</label><select class="form-select" id="modal-gender" required><option value="" disabled selected>Selecciona una opción</option><option value="Masculino">Masculino</option><option value="Femenino">Femenino</option><option value="Otro">Otro</option><option value="Prefiero no decirlo">Prefiero no decirlo</option></select></div>
                                <div class="mb-3"><label for="modal-experienceLevel" class="form-label">Nivel de Experiencia</label><select class="form-select" id="modal-experienceLevel" required><option value="" disabled selected>Selecciona una opción</option><option value="Principiante">Principiante</option><option value="Intermedio">Intermedio</option><option value="Avanzado">Avanzado</option></select></div>
                                <div class="mb-3"><label for="modal-goal" class="form-label">Objetivo</label><select class="form-select" id="modal-goal" required><option value="" disabled selected>Selecciona una opción</option><option value="Perder peso">Perder peso</option><option value="Ganar masa muscular">Ganar masa muscular</option><option value="Mantenerse en forma">Mantenerse en forma</option><option value="Mejorar resistencia">Mejorar resistencia</option></select></div>
                            </form>
                        </div>
                        <div class="modal-footer"><button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button><button type="button" id="createProfileBtn" class="btn btn-primary">Crear</button></div>
                    </div>
                </div>
            </div>
        `;
    };

    const initializeUserProfileLogic = () => {
        const noProfileView = document.getElementById('no-profile-view');
        const profileView = document.getElementById('profile-view');
        const updateProfileBtn = document.getElementById('updateProfileBtn');
        const deleteProfileBtn = document.getElementById('deleteProfileBtn');
        const createProfileBtn = document.getElementById('createProfileBtn');
        const updateForm = document.getElementById('updateProfileForm');
        const createProfileModal = new bootstrap.Modal(document.getElementById('createProfileModal'));
        let initialFormData = {};

        const handleApiResponse = async (response) => {
            const contentType = response.headers.get("content-type");
            if (response.ok) {
                return contentType && contentType.includes("application/json") ? await response.json() : null;
            } else {
                let errorMessage;
                if (contentType && contentType.includes("application/json")) {
                    const errorBody = await response.json();
                    errorMessage = errorBody.error || `Error ${response.status}`;
                } else { errorMessage = await response.text(); }
                throw new Error(errorMessage);
            }
        };

        const checkProfile = async () => {
            try {
                const response = await fetch('/api/user/profiles/me', { headers: { 'Authorization': `Bearer ${token}` } });
                if (response.ok) {
                    const profile = await response.json();
                    displayProfile(profile);
                    profileView.style.display = 'block';
                    noProfileView.style.display = 'none';
                } else if (response.status === 404 || response.status === 400) {
                    profileView.style.display = 'none';
                    noProfileView.style.display = 'block';
                } else {
                    const errorText = await response.text();
                    throw new Error(errorText);
                }
            } catch (error) {
                console.error('Error al verificar perfil:', error);
                showMessage('Error al conectar con el servidor.', 'danger');
            }
        };

        const displayProfile = (profile) => {
            const birthDate = new Date(profile.birthDate).toISOString().split('T')[0];
            document.getElementById('phone').value = profile.phone;
            document.getElementById('birthDate').value = birthDate;
            document.getElementById('weight').value = profile.weight;
            document.getElementById('height').value = profile.height;
            document.getElementById('gender').value = profile.gender;
            document.getElementById('experienceLevel').value = profile.experienceLevel;
            document.getElementById('goal').value = profile.goal;
            updateSliderValue('weight');
            updateSliderValue('height');
            initialFormData = getFormJson(updateForm);
        };

        const handleCreateProfile = async () => {
            const phone = document.getElementById('modal-phone').value;
            const birthDateValue = document.getElementById('modal-birthDate').value;
            const gender = document.getElementById('modal-gender').value;
            const experienceLevel = document.getElementById('modal-experienceLevel').value;
            const goal = document.getElementById('modal-goal').value;
            if (!phone || !birthDateValue || !gender || !experienceLevel || !goal) {
                showMessage('Por favor, completa todos los campos del formulario.', 'warning', 'modal-message-container');
                return;
            }
            const birthDateISO = new Date(birthDateValue).toISOString();
            const profileData = { phone, birthDate: birthDateISO, weight: parseFloat(document.getElementById('modal-weight').value), height: parseFloat(document.getElementById('modal-height').value), gender, experienceLevel, goal };
            try {
                const response = await fetch('/api/user/profiles', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify(profileData) });
                await handleApiResponse(response);
                createProfileModal.hide();
                showMessage('Perfil creado con éxito.', 'success');
                checkProfile();
            } catch (error) {
                console.error('Error al crear perfil:', error);
                showMessage(error.message, 'danger', 'modal-message-container');
            }
        };

        const handleUpdateProfile = async (event) => {
            event.preventDefault();
            const birthDateISO = new Date(document.getElementById('birthDate').value).toISOString();
            const profileData = { phone: document.getElementById('phone').value, birthDate: birthDateISO, weight: parseFloat(document.getElementById('weight').value), height: parseFloat(document.getElementById('height').value), gender: document.getElementById('gender').value, experienceLevel: document.getElementById('experienceLevel').value, goal: document.getElementById('goal').value };
            try {
                const response = await fetch('/api/user/profiles', { method: 'PUT', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify(profileData) });
                await handleApiResponse(response);
                showMessage('Perfil actualizado con éxito.', 'success');
                updateProfileBtn.disabled = true;
                initialFormData = getFormJson(updateForm);
            } catch (error) {
                console.error('Error al actualizar:', error);
                showMessage(error.message, 'danger');
            }
        };
        
        const handleDeleteProfile = async () => {
           
            const confirmed = await showAppConfirm('¿Estás seguro de que quieres eliminar tu perfil? Esta acción no se puede deshacer.');
            
            if (confirmed) {
                try {
                    const response = await fetch('/api/user/profiles', { method: 'DELETE', headers: { 'Authorization': `Bearer ${token}` } });
                    await handleApiResponse(response);
                    
                    await showAppAlert('Perfil eliminado con éxito.');
                    
                    localStorage.removeItem('token');
                    window.location.href = '/login';
                } catch (error) {
                    console.error('Error al eliminar perfil:', error);
                    showMessage(error.message, 'danger');
                }
            }
        };

        function showMessage(message, type, containerId = 'message-container') {
            const container = document.getElementById(containerId);
            container.innerHTML = `<div class="alert alert-${type}" role="alert">${message}</div>`;
            if (containerId === 'message-container') { window.scrollTo(0, 0); }
        }

        function getFormJson(form) {
            const formData = new FormData(form);
            const object = {};
            formData.forEach((value, key) => { object[key] = (key === 'weight' || key === 'height') ? parseFloat(value) : value; });
            return JSON.stringify(object);
        }

        function checkForChanges() {
            if (Object.keys(initialFormData).length === 0) return;
            const currentData = JSON.parse(getFormJson(updateForm));
            const initialData = JSON.parse(initialFormData);
            let hasChanged = Object.keys(currentData).some(key => {
                if (key === 'birthDate') {
                    const initialDate = new Date(initialData[key]).toISOString().split('T')[0];
                    return currentData[key] !== initialDate;
                }
                return currentData[key] !== initialData[key];
            });
            updateProfileBtn.disabled = !hasChanged;
        }

        function updateSliderValue(id) {
            const slider = document.getElementById(id);
            const display = document.getElementById(id + 'Value');
            if (slider && display) {
                display.textContent = slider.value;
                slider.addEventListener('input', () => { display.textContent = slider.value; });
            }
        }

        updateSliderValue('modal-weight');
        updateSliderValue('modal-height');
        updateForm.addEventListener('input', checkForChanges);
        updateForm.addEventListener('submit', handleUpdateProfile);
        deleteProfileBtn.addEventListener('click', handleDeleteProfile);
        createProfileBtn.addEventListener('click', handleCreateProfile);
        checkProfile();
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
            let resolved = false; 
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
    
    fetchUserDataAndRender();
});