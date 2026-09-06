'use strict';

(function() {
    const STORAGE_KEY = 'hfs_orange_filter';
    const FILTER_SELECT_ID = 'orange-filter-select';
    const EFFECT_SELECT_ID = 'orange-effect-select';
    const COLOR_SELECT_ID = 'orange-color-select';
    const SCOPE_SELECT_ID = 'orange-scope-select';
    
    const LEVELS = {
        0: [], // Off
        4:  [0.08, .33, .66, .92],
        8:  [0.06, .14, .28, .42, .56, .7, .85, .92],
        12: [0.06, .09, .18, .27, .36, .45, .55, .65, .75, .85, .90, .92],
        16: Array.from({length: 16}, (_, i) => +(i/15).toFixed(3))
    }

    const COLORS = {
        'orange': { 
            r: 1.30, g: 1.00, b: 0.00,
            rBase: 1.0, gRatio: 0.7576, bRatio: 0.0909
        },      
        'yellow-green': { 
            r: 0.92, g: 0.90, b: 0.00,
            rBase: 0.98, gRatio: 1.0102, bRatio: 0.00
        },
        'blue-green': { 
            r: 0.00, g: 1.00, b: 0.75,
            rBase: 0.80, gRatio: 1.10, bRatio: 1.20
        },
        'pure-red': { 
            r: 1.40, g: 0.60, b: 0.20,
            rBase: 0.8, gRatio: 0.15, bRatio: 0.05
        },
        'black-white': { 
            r: 1.0, g: 1.0, b: 1.0,
            rBase: 1.0, gRatio: 1.0, bRatio: 1.0
        }
    };

    const PIXELATION_CONFIGS = {
        0: { size: 1, name: 'None' },
        1: { size: 4, name: 'CRT Scanlines' },
        2: { size: 8, name: '45° Diagonal Grid' },
        3: { size: 12, name: 'Square Dot Grid' },
        4: { size: 16, name: 'Pixelation (Block)' },
        5: { size: 12, name: 'Pixel+45° Grid' }
    };

    const isLocalStorageSupported = () => {
        try {
            localStorage.setItem('test', '1');
            localStorage.removeItem('test');
            return true;
        } catch (e) {
            return false;
        }
    };

    const getStoredConfig = () => {
        const defaultConfig = {
            level: 4,
            effect: 0,
            color: 'orange',
            scope: 0
        };
        
        if (!isLocalStorageSupported()) return defaultConfig;
        
        try {
            const stored = localStorage.getItem(STORAGE_KEY);
            if (stored) {
                const parsed = JSON.parse(stored);
                if (parsed.scope === undefined) {
                    parsed.scope = parsed.level === 0 ? 0 : 1;
                }
                return parsed;
            }
            return defaultConfig;
        } catch (e) {
            return defaultConfig;
        }
    };

    const saveConfig = (config) => {
        if (isLocalStorageSupported()) {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
        }
    };

    function buildFilter(levels, effect, color) {
        if (levels === 0) return '';
        
        let l = LEVELS[levels];
        const colorConfig = COLORS[color] || COLORS.orange;
        
        let g, b;
        
        if (color === 'black-white') {
            g = l.map(v => +v.toFixed(3));
            b = l.map(v => +v.toFixed(3));
        } else {
            g = l.map(v => +(v * colorConfig.gRatio).toFixed(3));
            b = l.map(v => +(v * colorConfig.bRatio).toFixed(3));
            l = l.map(v => +(v * colorConfig.rBase).toFixed(3));
        }
        
        let pixelationEffect = '';
        let inputSource = 'SourceGraphic';
        
        if (effect === 4) {
            pixelationEffect = `
                <feMorphology operator="erode" radius="${PIXELATION_CONFIGS[4].size/20}" in="SourceGraphic" result="eroded"/>
                <feMorphology operator="dilate" radius="${PIXELATION_CONFIGS[4].size/20}" in="eroded" result="pixelated"/>
            `;
            inputSource = 'pixelated';
        } else if (effect === 5) {
            const pixelSize = PIXELATION_CONFIGS[5].size;
            pixelationEffect = `
                <feMorphology operator="erode" radius="${pixelSize/18}" in="SourceGraphic" result="eroded"/>
                <feMorphology operator="dilate" radius="${pixelSize/18}" in="eroded" result="pixelated"/>
            `;
            inputSource = 'pixelated';
        }
        
        return `
        <filter id="orange8bit" color-interpolation-filters="sRGB">
            ${pixelationEffect}
            <feColorMatrix type="saturate" values="0" in="${inputSource}" result="mono"/>
            <feComponentTransfer in="mono">
                <feFuncR type="discrete" tableValues="${l.join(' ')}"/>
                <feFuncG type="discrete" tableValues="${g.join(' ')}"/>
                <feFuncB type="discrete" tableValues="${b.join(' ')}"/>
            </feComponentTransfer>
            <feColorMatrix type="matrix" values="
                ${colorConfig.r.toFixed(2)} 0    0    0 0
                0    ${colorConfig.g.toFixed(2)} 0    0 0
                0    0    ${colorConfig.b.toFixed(2)} 0 0
                0    0    0    1 0
            "/>
        </filter>`;
    }

    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.id = 'orange-filter-svg';
    svg.style.position = 'absolute';
    svg.style.width = svg.style.height = '0';
    svg.style.pointerEvents = 'none';
    document.body.appendChild(svg);

    let currentConfig = getStoredConfig();

    function applyConfig(config, updateUI = true) {
        currentConfig = {...config};
        
        if (config.scope === 0) {
            svg.innerHTML = '';
            document.documentElement.removeAttribute('data-orange-filter');
            document.documentElement.removeAttribute('data-scanlines-effect');
            document.documentElement.removeAttribute('data-grid-effect');
            document.documentElement.removeAttribute('data-dotgrid-effect');
            document.documentElement.removeAttribute('data-pixelation-effect');
            document.documentElement.removeAttribute('data-pixel-diag-grid-effect');
            document.documentElement.removeAttribute('data-color-filter');
            document.documentElement.removeAttribute('data-filter-scope');
        } else {
            svg.innerHTML = buildFilter(config.level, config.effect, config.color);
            document.documentElement.setAttribute('data-orange-filter', 'true');
            document.documentElement.setAttribute('data-color-filter', config.color);
            document.documentElement.setAttribute('data-filter-scope', config.scope.toString());
            
            document.documentElement.removeAttribute('data-scanlines-effect');
            document.documentElement.removeAttribute('data-grid-effect');
            document.documentElement.removeAttribute('data-dotgrid-effect');
            document.documentElement.removeAttribute('data-pixelation-effect');
            document.documentElement.removeAttribute('data-pixel-diag-grid-effect');
            
            if (config.effect === 1) {
                document.documentElement.setAttribute('data-scanlines-effect', 'true');
            } else if (config.effect === 2) {
                document.documentElement.setAttribute('data-grid-effect', 'true');
            } else if (config.effect === 3) {
                document.documentElement.setAttribute('data-dotgrid-effect', 'true');
            } else if (config.effect === 4) {
                document.documentElement.setAttribute('data-pixelation-effect', 'true');
            } else if (config.effect === 5) {
                document.documentElement.setAttribute('data-pixel-diag-grid-effect', 'true');
            }
        }
        
        saveConfig(config);
        
        if (updateUI) {
            updateUIFromConfig(config);
        }
    }

    function updateUIFromConfig(config) {
        const filterSelect = document.getElementById(FILTER_SELECT_ID);
        const colorSelect = document.getElementById(COLOR_SELECT_ID);
        const effectSelect = document.getElementById(EFFECT_SELECT_ID);
        const scopeSelect = document.getElementById(SCOPE_SELECT_ID);
        
        if (filterSelect && colorSelect && effectSelect && scopeSelect) {
            scopeSelect.value = config.scope.toString();
            colorSelect.value = config.color;
            filterSelect.value = config.level.toString();
            effectSelect.value = config.effect.toString();
            
            // 获取容器元素
            const colorContainer = document.getElementById('color-container');
            const filterContainer = document.getElementById('filter-container');
            const effectContainer = document.getElementById('effect-container');
            
            // 根据 scope 决定是否隐藏
            if (config.scope === 0) {
                if (colorContainer) colorContainer.style.display = 'none';
                if (filterContainer) filterContainer.style.display = 'none';
                if (effectContainer) effectContainer.style.display = 'none';
            } else {
                if (colorContainer) colorContainer.style.display = '';
                if (filterContainer) filterContainer.style.display = '';
                if (effectContainer) effectContainer.style.display = '';
            }
        }
    }

    function insertControls() {
        const optionsDialog = document.querySelector('.dialog[aria-modal="true"]');
        if (!optionsDialog || document.getElementById(FILTER_SELECT_ID)) return;

        const themeSelect = document.getElementById('option-theme');
        if (!themeSelect) return;

        const controlsHTML = `
            <div id="scope-container" style="margin-bottom: 0.8em;">
                <label style="display: block; margin-bottom: 0.2em; font-weight: 500;">Filter Scope:</label>
                <select id="${SCOPE_SELECT_ID}" style="width: 100%; padding: 0.4em;">
                    <option value="0">Filter Off (All Effects)</option>
                    <option value="1">Interface Colors Only</option>
                    <option value="2">Interface + Images</option>
                    <option value="3">Full Range (Including Videos)</option>
                </select>
            </div>
            <div id="color-container" style="margin-bottom: 0.8em;">
                <label style="display: block; margin-bottom: 0.2em; font-weight: 500;">Color Tone:</label>
                <select id="${COLOR_SELECT_ID}" style="width: 100%; padding: 0.4em;">
                    <option value="orange">ANSI Safety Orange</option>
                    <option value="yellow-green">Luminescent Green</option>
                    <option value="blue-green">Bioluminescent Cyan</option>
                    <option value="pure-red">Night Vision Red</option>
                    <option value="black-white">B & W</option>
                </select>
            </div>
            <div id="filter-container" style="margin-bottom: 0.8em;">
                <label style="display: block; margin-bottom: 0.2em; font-weight: 500;">Color Levels:</label>
                <select id="${FILTER_SELECT_ID}" style="width: 100%; padding: 0.4em;">
                    <option value="4">4 levels (Minimal)</option>
                    <option value="8">8 levels (Retro)</option>
                    <option value="12">12 levels (Industrial)</option>
                    <option value="16">16 levels (Smoother)</option>
                </select>
            </div>
            <div id="effect-container" style="margin-bottom: 0.8em;">
                <label style="display: block; margin-bottom: 0.2em; font-weight: 500;">Overlay Effects:</label>
                <select id="${EFFECT_SELECT_ID}" style="width: 100%; padding: 0.4em;">
                    <option value="0">None</option>
                    <option value="1">CRT Scanlines</option>
                    <option value="2">45° Diagonal Grid</option>
                    <option value="3">Square Dot Grid</option>
                    <option value="4">Pixelation (Block)</option>
                    <option value="5">Pixel + 45° Grid</option>
                </select>
            </div>
        `;

        themeSelect.insertAdjacentHTML('afterend', controlsHTML);

        const filterSelect = document.getElementById(FILTER_SELECT_ID);
        const colorSelect = document.getElementById(COLOR_SELECT_ID);
        const effectSelect = document.getElementById(EFFECT_SELECT_ID);
        const scopeSelect = document.getElementById(SCOPE_SELECT_ID);

        updateUIFromConfig(currentConfig);

        scopeSelect.addEventListener('change', function() {
            const scopeValue = parseInt(this.value);
            currentConfig.scope = scopeValue;
            
            // 直接隐藏或显示容器
            const colorContainer = document.getElementById('color-container');
            const filterContainer = document.getElementById('filter-container');
            const effectContainer = document.getElementById('effect-container');
            
            if (scopeValue === 0) {
                if (colorContainer) colorContainer.style.display = 'none';
                if (filterContainer) filterContainer.style.display = 'none';
                if (effectContainer) effectContainer.style.display = 'none';
                
                if (currentConfig.level === 0) {
                    currentConfig.level = 4;
                    filterSelect.value = "4";
                }
                if (currentConfig.effect === undefined) {
                    currentConfig.effect = 0;
                    effectSelect.value = "0";
                }
            } else {
                if (colorContainer) colorContainer.style.display = '';
                if (filterContainer) filterContainer.style.display = '';
                if (effectContainer) effectContainer.style.display = '';
            }
            
            applyConfig(currentConfig, false);
        });

        colorSelect.addEventListener('change', function() {
            currentConfig.color = this.value;
            if (currentConfig.scope !== 0) {
                applyConfig(currentConfig, false);
            }
        });

        filterSelect.addEventListener('change', function() {
            currentConfig.level = parseInt(this.value);
            if (currentConfig.scope !== 0) {
                applyConfig(currentConfig, false);
            }
        });

        effectSelect.addEventListener('change', function() {
            currentConfig.effect = parseInt(this.value);
            if (currentConfig.scope !== 0) {
                applyConfig(currentConfig, false);
            }
        });
    }

    function init() {
        applyConfig(currentConfig, false);
        
        const observer = new MutationObserver(() => {
            if (document.querySelector('.dialog-title')?.textContent.includes('Options')) {
                setTimeout(() => {
                    insertControls();
                }, 100);
            }
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();