(() => {
    'use strict';

    // Hjälpfunktion för att kolla om ett ID finns sparat i arrayen
    const isSaved = (savedArray, id) => savedArray.some(val => Number(val) === Number(id));

    // Funktion för att bygga och skriva ut HTML-gränssnittet
    const renderTaxonomiesUI = (container) => {
        if (!window.biuTaxData) return;
        const data = window.biuTaxData;

        // 1. KATEGORIER
        let catOptions = '<option value="">-- Välj kategori --</option>';
        data.terms.categories.forEach(term => {
            const selected = isSaved(data.saved.categories, term.term_id) ? 'selected' : '';
            catOptions += `<option value="${term.term_id}" ${selected}>${term.name}</option>`;
        });

        // 2. ÅLDERSGRUPPER
        let ageCheckboxes = '';
        data.terms.ages.forEach(term => {
            const checked = isSaved(data.saved.ages, term.term_id) ? 'checked' : '';
            ageCheckboxes += `<label style="display:block; margin-bottom: 6px;"><input type="checkbox" name="biu_age_groups[]" value="${term.term_id}" ${checked}> ${term.name}</label>`;
        });

        // 3. TAGGAR (Med Vanilla JS sökstruktur)
        let tagCheckboxes = '';
        data.terms.tags.forEach(term => {
            const checked = isSaved(data.saved.tags, term.term_id) ? 'checked' : '';
            // Vi lägger till klassen 'biu-tag-item' för att kunna filtrera på dem via JS
            tagCheckboxes += `<label class="biu-tag-item" style="display:block; margin-bottom: 6px;"><input type="checkbox" name="biu_event_tags[]" value="${term.term_id}" ${checked}> <span class="biu-tag-name">${term.name}</span></label>`;
        });

        container.innerHTML = `
            <input type="hidden" name="biu_taxonomies_meta_nonce" value="${data.nonce}">
            <div style="padding-top: 5px;">
                <div style="margin-bottom: 15px;">
                    <label style="font-weight: 700; display: block; margin-bottom: 6px;">Kategori</label>
                    <select name="biu_event_category" style="width:100%; height: 32px;">
                        ${catOptions}
                    </select>
                </div>
                <div style="margin-bottom: 15px;">
                    <label style="font-weight: 700; display: block; margin-bottom: 6px;">Åldersgrupper</label>
                    <div style="max-height: 150px; overflow-y: auto; border: 1px solid #ccd0d4; padding: 10px; background: #fff; border-radius: 3px;">
                        ${ageCheckboxes}
                    </div>
                </div>
                <div style="margin-bottom: 15px;">
                    <label style="font-weight: 700; display: block; margin-bottom: 6px;">Taggar (Valfritt)</label>
                    <input type="text" id="biu-tag-search-input" placeholder="Sök tagg..." style="width:100%; margin-bottom: 8px; box-sizing: border-box; height: 32px;">
                    <div id="biu-tag-list-container" style="max-height: 150px; overflow-y: auto; border: 1px solid #ccd0d4; padding: 10px; background: #fff; border-radius: 3px;">
                        ${tagCheckboxes}
                    </div>
                </div>
            </div>
        `;

        // --- FILTRERINGSLOGIK I REN VANILLA JS ---
        const searchInput = document.getElementById('biu-tag-search-input');
        const tagItems = document.querySelectorAll('.biu-tag-item');

        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                const searchTerm = e.target.value.toLowerCase();
                
                tagItems.forEach(item => {
                    const tagName = item.querySelector('.biu-tag-name').textContent.toLowerCase();
                    // Visa om taggen innehåller sökordet, annars dölj
                    if (tagName.includes(searchTerm)) {
                        item.style.display = 'block';
                    } else {
                        item.style.display = 'none';
                    }
                });
            });
        }
    };

    // --- LOGIK FÖR ATT RITA UPP OCH DÖLJA BOXAR ---

    // 1. OBEROENDE POLLING: Rita upp Taxonomierna
    let taxAttempts = 0;
    const taxInterval = setInterval(() => {
        taxAttempts++;
        const taxonomiesBoxInside = document.querySelector('#pods-meta-taxonomies .inside');
        if (taxonomiesBoxInside) {
            clearInterval(taxInterval);
            renderTaxonomiesUI(taxonomiesBoxInside);
        }
        if (taxAttempts > 100) clearInterval(taxInterval); // Ge upp efter 10 sekunder
    }, 100);

    // 2. OBEROENDE LOGIK: Dölj/visa rutor vid "Är ett paket"
    const applyToggleLogic = () => {
        const packageCheckbox = document.querySelector('input[name="pods_meta_is_package"]');
        const platsOchTidBox  = document.getElementById('pods-meta-plats-och-tid');
        const taxonomiesBox   = document.getElementById('pods-meta-taxonomies');

        if (packageCheckbox) {
            const isChecked = packageCheckbox.checked;
            if (platsOchTidBox) platsOchTidBox.style.display = isChecked ? 'none' : 'block';
            if (taxonomiesBox)  taxonomiesBox.style.display  = isChecked ? 'none' : 'block';
        }
    };

    let toggleAttempts = 0;
    const toggleInterval = setInterval(() => {
        toggleAttempts++;
        const packageCheckbox = document.querySelector('input[name="pods_meta_is_package"]');
        if (packageCheckbox) {
            clearInterval(toggleInterval);
            applyToggleLogic(); 
        }
        if (toggleAttempts > 100) clearInterval(toggleInterval);
    }, 100);

    document.addEventListener('change', (e) => {
        if (e.target && e.target.name === 'pods_meta_is_package') {
            applyToggleLogic();
        }
    });

})();