/**
 * BIUGU - Kalenderapplikation (Dropdown-tid & Ren Wireframe-layout)
 */
(() => {
    'use strict';

    console.log('🚀 BIUGU: Startar optimerad wireframe-motor...');
    
    const biuPlacesData = window.biuCalendarSetup?.places || [];
    const biuAreasData = window.biuCalendarSetup?.areas || [];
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

        let placeOptions = '<option value="">-- Välj en --</option>';
        biuPlacesData.forEach(p => placeOptions += `<option value="${p.id}">${p.title}</option>`);

        let areaOptions = '<option value="">-- Välj ett --</option>';
        biuAreasData.forEach(a => areaOptions += `<option value="${a.id}">${a.title}</option>`);

        // Hjälpfunktion för att generera tids-dropdowns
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

        const wrapper = document.createElement('div');
        wrapper.className = 'biu-generator-wrapper-div';
        wrapper.innerHTML = `
            <div class="biu-generator-box">
                <input type="hidden" name="biu_occurrences_transport" id="biu-occurrences-transport-field">
                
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
                        <label>Område *</label>
                        <select id="biu-field-area">${areaOptions}</select>
                    </div>
                    <div class="biu-form-group">
                        <label>Plats *</label>
                        <select id="biu-field-location">${placeOptions}</select>
                    </div>
                </div>

                <div class="biu-form-row" id="biu-custom-settings-row" style="display:none;">
                    <div class="biu-form-group" style="max-width: 200px;">
                        <label>Repetation *</label>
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

                <div class="biu-form-row" id="biu-dynamic-date-row"></div>

                <div id="biu-exclude-row" style="display:none;">
                    <div class="biu-form-row" style="align-items: flex-end;">
                        <div class="biu-form-group" style="max-width: 200px;">
                            <label>Uteslut datum *</label>
                            <input type="date" id="biu-field-exclude">
                        </div>
                        <button type="button" id="biu-btn-add-exclude" class="button biu-btn-wire-secondary">Lägg till</button>
                    </div>
                    <div class="biu-exclude-container" id="biu-exclude-pills"></div>
                </div>

                <div class="biu-btn-container">
                    <button type="button" id="biu-btn-submit-master" class="biu-btn-submit">Lägg till +</button>
                </div>
            </div>

            <div class="biu-list-header">Fler tillfällen</div>
            <div id="biu-master-list-render" class="biu-master-grid-container"></div>
        `;
        
        targetBoxInside.appendChild(wrapper);

        const repeatSelect    = document.getElementById('biu-field-repeat');
        const customSettings  = document.getElementById('biu-custom-settings-row');
        const excludeRow      = document.getElementById('biu-exclude-row');
        const transportField  = document.getElementById('biu-occurrences-transport-field');
        const areaSelect      = document.getElementById('biu-field-area');
        const locationSelect  = document.getElementById('biu-field-location');

        const formatLocalDate = (dateObj) => {
            const y = dateObj.getFullYear();
            const m = String(dateObj.getMonth() + 1).padStart(2, '0');
            const d = String(dateObj.getDate()).padStart(2, '0');
            return `${y}-${m}-${d}`;
        };

        const getSwedishMonth = (dateStr) => {
            const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Maj', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dec'];
            const d = new Date(dateStr);
            return isNaN(d.getTime()) ? 'Mån' : months[d.getMonth()];
        };

        const toggleFormLayout = () => {
            const mode = repeatSelect.value;
            const dateRow = document.getElementById('biu-dynamic-date-row');

            customSettings.style.display = (mode === 'custom') ? 'flex' : 'none';
            excludeRow.style.display = (mode === 'en_gang') ? 'none' : 'block';

            // Generera tidskomponenterna med dropdown-menyer istället för klockor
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

            if (mode === 'en_gang') {
                dateRow.innerHTML = `
                    <div class="biu-form-group">
                        <label>Datum *</label>
                        <input type="date" id="biu-date-start">
                    </div>
                    ${timeSelectorsHtml}
                `;
            } else {
                dateRow.innerHTML = `
                    <div class="biu-form-group">
                        <label>Datum Start *</label>
                        <input type="date" id="biu-date-start">
                    </div>
                    <div class="biu-date-separator">-</div>
                    <div class="biu-form-group">
                        <label>Datum Slut *</label>
                        <input type="date" id="biu-date-end">
                        <span id="biu-max-hint" style="font-size:11px; color:#d94f5c; margin-top:4px; font-weight:600;"></span>
                    </div>
                    ${timeSelectorsHtml}
                `;

                document.getElementById('biu-date-start').addEventListener('change', enforce6MonthLimit);
                document.getElementById('biu-date-end').addEventListener('change', enforce6MonthLimit);
            }
        };

        const enforce6MonthLimit = () => {
            const startInput = document.getElementById('biu-date-start');
            const endInput   = document.getElementById('biu-date-end');
            const hint       = document.getElementById('biu-max-hint');
            
            if (!startInput || !startInput.value) return;

            const sParts = startInput.value.split('-');
            const maxLimit = new Date(sParts[0], sParts[1] - 1, sParts[2]);
            maxLimit.setMonth(maxLimit.getMonth() + 6);
            const maxLimitStr = formatLocalDate(maxLimit);

            if (endInput) {
                endInput.setAttribute('max', maxLimitStr);
                if (hint) hint.innerHTML = `(Max t.o.m ${maxLimitStr})`;

                if (endInput.value && endInput.value > maxLimitStr) {
                    alert('⚠️ Slutdatum har begränsats till maxgränsen (6 månader).');
                    endInput.value = maxLimitStr;
                }
            }
        };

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
            
            if (!areaSelect.value) return alert('Du måste välja ett "Område"!');
            if (!locationSelect.value) return alert('Du måste välja en "Plats"!');
            if (!startDField || !startDField.value) return alert('Du måste välja ett startdatum!');

            // Bygg ihop HH:MM-strängarna från dropdown-menyerna live
            const startTime = `${document.getElementById('biu-time-sh').value}:${document.getElementById('biu-time-sm').value}`;
            const endTime   = `${document.getElementById('biu-time-eh').value}:${document.getElementById('biu-time-em').value}`;

            const mode = repeatSelect.value;
            const locationId = locationSelect.value;
            const areaId     = areaSelect.value;

            if (mode === 'en_gang') {
                localOccurrences.push({
                    id: null, 
                    date: startDField.value,
                    start_time: startTime,
                    end_time: endTime,
                    location: locationId,
                    omrade: areaId
                });
            } else {
                const endDField = document.getElementById('biu-date-end');
                if (!endDField || !endDField.value) return alert('Du måste välja ett slutdatum för serien!');

                const sParts = startDField.value.split('-');
                const current = new Date(sParts[0], sParts[1] - 1, sParts[2]);

                const eParts = endDField.value.split('-');
                const endLoop = new Date(eParts[0], eParts[1] - 1, eParts[2]);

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
                    const currentDateStr = formatLocalDate(current);

                    if (!excludedDates.includes(currentDateStr)) {
                        localOccurrences.push({
                            id: null,
                            date: currentDateStr,
                            start_time: startTime,
                            end_time: endTime,
                            location: locationId,
                            omrade: areaId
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
                
                const matchedArea  = biuAreasData.find(a => a.id == occ.omrade);
                const areaTitle    = matchedArea ? matchedArea.title : 'Inget område';

                const monthLabel   = getSwedishMonth(occ.date);
                const dayLabel     = new Date(occ.date).getDate();

                // Separera sparad tid till timme/minut för dropdownsen i inline-ändringen
                const [sh, sm] = occ.start_time.split(':');
                const [eh, em] = occ.end_time.split(':');

                let inlineAreaOptions = '';
                biuAreasData.forEach(a => inlineAreaOptions += `<option value="${a.id}" ${occ.omrade == a.id ? 'selected' : ''}>${a.title}</option>`);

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
                        <div class="" style="align-items: flex-end;">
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
                                <label>Ändra Område</label>
                                <select class="biu-edit-area" data-index="${index}">${inlineAreaOptions}</select>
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

            document.querySelectorAll('.biu-edit-sh, .biu-edit-sm, .biu-edit-eh, .biu-edit-em, .biu-edit-loc, .biu-edit-area').forEach(input => {
                input.addEventListener('change', function() {
                    const idx = this.getAttribute('data-index');
                    const panel = document.getElementById(`biu-edit-panel-${idx}`);
                    
                    // Om det är tids-dropdowns, baka ihop dem till HH:MM innan vi sparar
                    if (this.classList.contains('biu-edit-sh') || this.classList.contains('biu-edit-sm')) {
                        const sh = panel.querySelector('.biu-edit-sh').value;
                        const sm = panel.querySelector('.biu-edit-sm').value;
                        localOccurrences[idx].start_time = `${sh}:${sm}`;
                    }
                    if (this.classList.contains('biu-edit-eh') || this.classList.contains('biu-edit-em')) {
                        const eh = panel.querySelector('.biu-edit-eh').value;
                        const em = panel.querySelector('.biu-edit-em').value;
                        localOccurrences[idx].end_time = `${eh}:${em}`;
                    }
                    
                    if (this.classList.contains('biu-edit-loc')) localOccurrences[idx].location = this.value;
                    if (this.classList.contains('biu-edit-area')) localOccurrences[idx].omrade = this.value;
                    
                    if (transportField) transportField.value = JSON.stringify(localOccurrences);
                    
                    // Rita om listan för att uppdatera texterna direkt på brickan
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