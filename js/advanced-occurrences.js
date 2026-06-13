(() => {
    'use strict';

    console.log('🚀 BIUGU: Startar optimerad och normaliserad kalendermotor...');
    
    const biuPlacesData = window.biuCalendarSetup?.places || [];
    let localOccurrences = window.biuCalendarSetup?.occurrences || [];
    let excludedDates = [];
    let attempts = 0;

    const checkExist = setInterval(() => {
        attempts++;
        const targetBoxInside = document.querySelector('#pods-meta-plats-och-tid .inside');
        if (targetBoxInside) {
            clearInterval(checkExist);
            initOccurrenceManager(targetBoxInside);
        }
        if (attempts > 60) clearInterval(checkExist);
    }, 100);

    const initOccurrenceManager = (targetBoxInside) => {
        targetBoxInside.innerHTML = '';

        let placeOptions = '<option value="">-- Välj en plats --</option>';
        biuPlacesData.forEach(p => placeOptions += `<option value="${p.id}">${p.title}</option>`);

        const generateHourOptions = (selectedHour = '12') => {
            let html = '';
            for (let i = 0; i < 24; i++) {
                const h = String(i).padStart(2, '0');
                html += `<option value="${h}" ${h === selectedHour ? 'selected' : ''}>${h}</option>`;
            }
            return html;
        };

        const generateMinuteOptions = (selectedMinute = '00') => {
            let html = '';
            for (let i = 0; i < 60; i += 5) {
                const m = String(i).padStart(2, '0');
                html += `<option value="${m}" ${m === selectedMinute ? 'selected' : ''}>${m}</option>`;
            }
            return html;
        };

        const todayObj = new Date();
        const maxDateObj = new Date();
        maxDateObj.setMonth(maxDateObj.getMonth() + 6);

        const formatISO = (d) => d.toISOString().split('T')[0];
        const minDateStr = formatISO(todayObj);
        const maxDateStr = formatISO(maxDateObj);

        const timeSelectorsHtml = `
            <div class="biu-form-group biu-time-block-wrapper">
                <label>Tid *</label>
                <div class="biu-time-dropdown-flex">
                    <select id="biu-time-sh">${generateHourOptions('12')}</select>
                    <span>:</span>
                    <select id="biu-time-sm">${generateMinuteOptions('00')}</select>
                    <span class="biu-time-dash">-</span>
                    <select id="biu-time-eh">${generateHourOptions('13')}</select>
                    <span>:</span>
                    <select id="biu-time-em">${generateMinuteOptions('00')}</select>
                </div>
            </div>
        `;

        const wrapper = document.createElement('div');
        wrapper.className = 'biu-generator-wrapper-div';
        
        // Vi skapar HTML-strukturen för datum EN GÅNG för att inte radera minnet.
        wrapper.innerHTML = `
            <div class="biu-generator-box">
                <input type="hidden" name="biu_occurrences_transport" id="biu-occurrences-transport-field">
                <input type="hidden" name="biu_occurrences_nonce" value="${window.biuCalendarSetup?.nonce || ''}">
                
                <div class="biu-form-row">
                    <div class="biu-form-group" style="max-width: 250px;">
                        <label>Repeterar</label>
                        <select id="biu-field-repeat">
                            <option value="en_gang">En gång</option>
                            <option value="veckovis">Veckovis</option>
                            <option value="manadsvis">Månadsvis</option>
                            <option value="custom">Custom</option>
                        </select>
                    </div>
                </div>

                <div class="biu-form-row">
                    <div class="biu-form-group">
                        <label>Plats *</label>
                        <select id="biu-field-location">${placeOptions}</select>
                        <span id="biu-detected-area-badge" style="font-size:12px; margin-top:6px; font-weight:700; color:#0073aa;"></span>
                    </div>
                </div>

                <div class="biu-form-row" id="biu-custom-settings-row" style="display:none;">
                    <div class="biu-form-group" style="max-width: 200px;">
                        <label>Repetition *</label>
                        <select id="biu-custom-type">
                            <option value="dagligen">Dagvis</option>
                            <option value="veckovis" selected>Veckovis</option>
                        </select>
                    </div>
                    <div class="biu-form-group" style="max-width: 150px;">
                        <label>Intervall (Var X:e) *</label>
                        <input type="number" id="biu-custom-interval" value="1" min="1">
                    </div>
                </div>

                <div class="biu-form-row" id="biu-dynamic-date-row">
                    <div class="biu-form-group">
                        <label id="biu-start-date-label">Datum *</label>
                        <input type="date" id="biu-date-start" min="${minDateStr}" max="${maxDateStr}">
                    </div>
                    <div class="biu-date-separator" id="biu-date-separator" style="display:none;">-</div>
                    <div class="biu-form-group" id="biu-end-date-group" style="display:none;">
                        <label>Datum Slut *</label>
                        <input type="date" id="biu-date-end" min="${minDateStr}" max="${maxDateStr}">
                    </div>
                    ${timeSelectorsHtml}
                </div>

                <div id="biu-exclude-row" style="display:none;">
                    <div class="biu-form-row" style="align-items: flex-end;">
                        <div class="biu-form-group" style="max-width: 200px;">
                            <label>Uteslut datum</label>
                            <input type="date" id="biu-field-exclude" min="${minDateStr}" max="${maxDateStr}">
                        </div>
                        <button type="button" id="biu-btn-add-exclude" class="button biu-btn-wire-secondary">Lägg till</button>
                    </div>
                    <div class="biu-exclude-container" id="biu-exclude-pills"></div>
                </div>

                <div class="biu-btn-container">
                    <button type="button" id="biu-btn-submit-master" class="biu-btn-submit">Lägg till +</button>
                </div>
            </div>

            <div class="biu-list-header" style="background:#fff; padding: 10px; border-radius:3px; border:1px solid #ccd0d4;">Tillagda Tillfällen</div>
            <div id="biu-master-list-render" class="biu-master-grid-container"></div>
        `;
        
        targetBoxInside.appendChild(wrapper);

        const repeatSelect    = document.getElementById('biu-field-repeat');
        const customSettings  = document.getElementById('biu-custom-settings-row');
        const excludeRow      = document.getElementById('biu-exclude-row');
        const transportField  = document.getElementById('biu-occurrences-transport-field');
        const locationSelect  = document.getElementById('biu-field-location');
        const areaBadge       = document.getElementById('biu-detected-area-badge');
        
        // Element för datumlogiken
        const startDateLabel  = document.getElementById('biu-start-date-label');
        const endDateGroup    = document.getElementById('biu-end-date-group');
        const dateSeparator   = document.getElementById('biu-date-separator');

        locationSelect.addEventListener('change', function() {
            const matched = biuPlacesData.find(p => p.id == this.value);
            areaBadge.textContent = matched ? `Område: ${matched.area} (Hämtas automatiskt)` : '';
        });

        const getSwedishMonth = (dateStr) => {
            const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Maj', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dec'];
            const d = new Date(dateStr);
            return isNaN(d.getTime()) ? 'Mån' : months[d.getMonth()];
        };

        const toggleFormLayout = () => {
            const mode = repeatSelect.value;
            
            customSettings.style.display = (mode === 'custom') ? 'flex' : 'none';
            excludeRow.style.display = (mode === 'en_gang') ? 'none' : 'block';

            // Dölj eller visa elementen istället för att använda innerHTML (Bevarar formulärdata)
            if (mode === 'en_gang') {
                startDateLabel.innerText = 'Datum *';
                endDateGroup.style.display = 'none';
                dateSeparator.style.display = 'none';
            } else {
                startDateLabel.innerText = 'Datum Start *';
                endDateGroup.style.display = 'flex';
                dateSeparator.style.display = 'flex';
            }
        };

        // Säkerhetsspärr: Slutdatum får inte vara innan Startdatum
        document.getElementById('biu-date-start').addEventListener('change', function() {
            const endInput = document.getElementById('biu-date-end');
            if (endInput) {
                endInput.min = this.value;
                if (endInput.value && endInput.value < this.value) endInput.value = this.value;
            }
        });

        document.getElementById('biu-btn-add-exclude').addEventListener('click', () => {
            const exInput = document.getElementById('biu-field-exclude');
            if (!exInput.value) return;
            if (!excludedDates.includes(exInput.value)) {
                excludedDates.push(exInput.value);
                renderExcludePills();
            }
            exInput.value = '';
        });

        const renderExcludePills = () => {
            const container = document.getElementById('biu-exclude-pills');
            container.innerHTML = '';
            excludedDates.forEach(date => {
                const pill = document.createElement('div');
                pill.className = 'biu-exclude-pill';
                pill.innerHTML = `${date} <b>X</b>`;
                pill.addEventListener('click', () => {
                    excludedDates = excludedDates.filter(d => d !== date);
                    renderExcludePills();
                });
                container.appendChild(pill);
            });
        };

        document.getElementById('biu-btn-submit-master').addEventListener('click', () => {
            const startDField = document.getElementById('biu-date-start');
            if (!locationSelect.value) return alert('Du måste välja en plats!');
            if (!startDField || !startDField.value) return alert('Du måste välja ett startdatum!');

            const startTime = `${document.getElementById('biu-time-sh').value}:${document.getElementById('biu-time-sm').value}`;
            const endTime   = `${document.getElementById('biu-time-eh').value}:${document.getElementById('biu-time-em').value}`;
            const mode = repeatSelect.value;
            const locationId = locationSelect.value;

            if (mode === 'en_gang') {
                localOccurrences.push({
                    id: null, 
                    date: startDField.value,
                    start_time: startTime,
                    end_time: endTime,
                    location: locationId
                });
            } else {
                const endDField = document.getElementById('biu-date-end');
                if (!endDField || !endDField.value) return alert('Du måste välja ett slutdatum för serien!');

                const sParts = startDField.value.split('-');
                const current = new Date(sParts[0], sParts[1] - 1, sParts[2]);
                const eParts = endDField.value.split('-');
                const endLoop = new Date(eParts[0], eParts[1] - 1, eParts[2]);

                if (endLoop > maxDateObj) {
                    alert('⚠️ Slutdatumet sträcker sig längre än de tillåtna 6 månaderna och har beskurits.');
                    endLoop.setTime(maxDateObj.getTime());
                }

                let skipDays = 7; 
                if (mode === 'manadsvis') skipDays = 'monthly';
                if (mode === 'custom') {
                    const cType = document.getElementById('biu-custom-type').value;
                    const cInterval = parseInt(document.getElementById('biu-custom-interval').value, 10) || 1;
                    skipDays = (cType === 'dagligen') ? cInterval : cInterval * 7;
                }

                let loopCount = 0;
                while (current <= endLoop && loopCount < 150) {
                    loopCount++;
                    const y = current.getFullYear();
                    const m = String(current.getMonth() + 1).padStart(2, '0');
                    const d = String(current.getDate()).padStart(2, '0');
                    const currentDateStr = `${y}-${m}-${d}`;

                    if (!excludedDates.includes(currentDateStr)) {
                        localOccurrences.push({
                            id: null,
                            date: currentDateStr,
                            start_time: startTime,
                            end_time: endTime,
                            location: locationId
                        });
                    }

                    if (skipDays === 'monthly') {
                        current.setMonth(current.getMonth() + 1);
                    } else {
                        current.setDate(current.getDate() + skipDays);
                    }
                }
            }

            localOccurrences.sort((a, b) => new Date(a.date) - new Date(b.date));
            if (document.getElementById('biu-date-start')) document.getElementById('biu-date-start').value = '';
            if (document.getElementById('biu-date-end')) document.getElementById('biu-date-end').value = '';

            excludedDates = [];
            const pillContainer = document.getElementById('biu-exclude-pills');
            if (pillContainer) pillContainer.innerHTML = '';

            renderMasterList();
        });

        const renderMasterList = () => {
            const listDiv = document.getElementById('biu-master-list-render');
            listDiv.innerHTML = '';

            if (localOccurrences.length === 0) {
                listDiv.innerHTML = '<p style="color:#666;font-style:italic;font-size:13px;margin-top:10px;">Inga tillagda tillfällen än.</p>';
                if (transportField) transportField.value = '';
                return;
            }

            localOccurrences.forEach((occ, index) => {
                const matchedPlace = biuPlacesData.find(p => p.id == occ.location);
                const placeTitle   = matchedPlace ? matchedPlace.title : 'Ingen plats';
                const areaTitle    = matchedPlace ? matchedPlace.area : 'Inget område';
                const monthLabel   = getSwedishMonth(occ.date);
                const dayLabel     = new Date(occ.date).getDate();

                const [sh, sm] = occ.start_time.split(':');
                const [eh, em] = occ.end_time.split(':');

                let inlinePlaceOptions = '';
                biuPlacesData.forEach(p => inlinePlaceOptions += `<option value="${p.id}" ${occ.location == p.id ? 'selected' : ''}>${p.title}</option>`);

                const item = document.createElement('div');
                item.className = 'biu-wire-item-row';
                item.innerHTML = `
                    <div class="biu-wire-main-bar biu-toggle-edit" data-index="${index}">
                        <div class="biu-wire-date-badge">
                            <span class="biu-badge-m">${monthLabel}</span>
                            <span class="biu-badge-d">${dayLabel}</span>
                        </div>
                        <div class="biu-wire-details">
                            <div class="biu-wire-time">Kl ${occ.start_time} - ${occ.end_time}</div>
                            <div class="biu-wire-meta-text">${areaTitle} - ${placeTitle}</div>
                        </div>
                        <div class="biu-wire-delete-btn biu-delete-occ" data-index="${index}">X</div>
                    </div>
                    
                    <div id="biu-edit-panel-${index}" class="biu-wire-edit-panel" style="display:none;">
                        <div style="align-items: flex-end;">
                            <div class="biu-form-group" style="min-width:160px; max-width:160px;">
                                <label>Ändra tid</label>
                                <div class="biu-time-dropdown-flex">
                                    <select class="biu-edit-sh" data-index="${index}">${generateHourOptions(sh)}</select>
                                    <span>:</span>
                                    <select class="biu-edit-sm" data-index="${index}">${generateMinuteOptions(sm)}</select>
                                    <span class="biu-time-dash">-</span>
                                    <select class="biu-edit-eh" data-index="${index}">${generateHourOptions(eh)}</select>
                                    <span>:</span>
                                    <select class="biu-edit-em" data-index="${index}">${generateMinuteOptions(em)}</select>
                                </div>
                            </div>
                            <div class="biu-form-group">
                                <label>Ändra Plats</label>
                                <select class="biu-edit-loc" data-index="${index}">${inlinePlaceOptions}</select>
                            </div>
                        </div>
                    </div>
                `;
                listDiv.appendChild(item);
            });

            if (transportField) transportField.value = JSON.stringify(localOccurrences);
            attachEvents();
        };

        const attachEvents = () => {
            document.querySelectorAll('.biu-delete-occ').forEach(btn => btn.parentNode.replaceChild(btn.cloneNode(true), btn));
            document.querySelectorAll('.biu-toggle-edit').forEach(btn => btn.parentNode.replaceChild(btn.cloneNode(true), btn));

            document.querySelectorAll('.biu-delete-occ').forEach(btn => {
                btn.addEventListener('click', function(e) {
                    e.stopPropagation(); 
                    const idx = this.getAttribute('data-index');
                    localOccurrences.splice(idx, 1);
                    renderMasterList();
                });
            });

            document.querySelectorAll('.biu-wire-main-bar').forEach(btn => {
                btn.addEventListener('click', function() {
                    const idx = this.getAttribute('data-index');
                    const panel = document.getElementById(`biu-edit-panel-${idx}`);
                    panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
                });
            });

            document.querySelectorAll('.biu-edit-sh, .biu-edit-sm, .biu-edit-eh, .biu-edit-em, .biu-edit-loc').forEach(input => {
                input.addEventListener('change', function() {
                    const idx = this.getAttribute('data-index');
                    const panel = document.getElementById(`biu-edit-panel-${idx}`);
                    
                    if (this.classList.contains('biu-edit-sh') || this.classList.contains('biu-edit-sm')) {
                        localOccurrences[idx].start_time = `${panel.querySelector('.biu-edit-sh').value}:${panel.querySelector('.biu-edit-sm').value}`;
                    }
                    if (this.classList.contains('biu-edit-eh') || this.classList.contains('biu-edit-em')) {
                        localOccurrences[idx].end_time = `${panel.querySelector('.biu-edit-eh').value}:${panel.querySelector('.biu-edit-em').value}`;
                    }
                    if (this.classList.contains('biu-edit-loc')) {
                        localOccurrences[idx].location = this.value;
                    }
                    
                    if (transportField) transportField.value = JSON.stringify(localOccurrences);
                    renderMasterList();
                    document.getElementById(`biu-edit-panel-${idx}`).style.display = 'block';
                });
            });
        };

        repeatSelect.addEventListener('change', toggleFormLayout);
        toggleFormLayout();
        renderMasterList();
    };
})();