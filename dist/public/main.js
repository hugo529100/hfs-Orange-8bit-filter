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

    /* ------------------------------------------------------------------
     * Cyberpunk 2077 palettes
     * 每組色譜都有「日間」與「夜間」兩條著色階梯，直接跟隨網站原生明暗主題：
     *   淺色主題（沒有 .theme-dark）→ 日間
     *   深色主題（.theme-dark）      → 夜間
     *   stops    = [位置 0..1, HEX]，由暗到亮排列，位置＝灰階亮度
     *   contrast = 著色前的色調曲線（>1 加強對比、<1 提亮）
     * 量化成 N 級時，每一級直接取階梯上的一種顏色，
     * 所以光影會變成「不同色相的階梯」而不是單色漸層。
     * ------------------------------------------------------------------ */
    const CYBER_RAMPS = {
        // A：日間＝紅＋黃（橙色漸變，參考紅標籤 #F8103C）／夜間＝霓虹紅藍
        'cyber-a': {
            day: {
                contrast: 1.10,
                stops: [
                    [0.00, '#0A0A18'], [0.03, '#161022'], [0.09, '#33251E'],
                    [0.115, '#22456F'], [0.13, '#22456F'], [0.15, '#5A2A1E'],
                    [0.19, '#8A1026'], [0.25, '#C0102E'], [0.31, '#E81038'],
                    [0.37, '#F8103C'], [0.44, '#FF4A1E'], [0.51, '#FF6A00'],
                    [0.58, '#FF8A00'], [0.65, '#FFB300'], [0.72, '#FFD300'],
                    [0.80, '#FFE600'], [0.87, '#F8F000'], [0.93, '#FFEE12'],
                    [0.97, '#FFF22E'], [1.00, '#FFF65A']
                ]
            },
            night: {
                contrast: 1.15,
                stops: [
                    [0.00, '#02061A'], [0.07, '#0A1230'], [0.13, '#221036'],
                    [0.19, '#4A0F26'], [0.25, '#7A0F22'], [0.31, '#B51122'],
                    [0.37, '#E51724'], [0.43, '#FF261C'], [0.50, '#FF3630'],
                    [0.56, '#E01F98'], [0.62, '#B02BD8'], [0.68, '#8A2BF0'],
                    [0.74, '#5A3AF5'], [0.80, '#2E5BFF'], [0.86, '#0E8CFF'],
                    [0.91, '#00C4FF'], [0.96, '#3FD8FF'], [1.00, '#7FC0FF']
                ]
            }
        },
        // B：日間＝賽博黃／夜間＝霓虹紫藍
        'cyber-b': {
            day: {
                contrast: 1.10,
                stops: [
                    [0.00, '#030E16'], [0.06, '#072029'], [0.12, '#0B3A44'],
                    [0.18, '#0C5A63'], [0.24, '#0A7E86'], [0.30, '#00A2A8'],
                    [0.36, '#1E86D0'], [0.42, '#3A5BE8'], [0.48, '#7A3CE0'],
                    [0.54, '#B02BD0'], [0.60, '#E01FB8'], [0.66, '#FF2E8A'],
                    [0.72, '#FF3D4A'], [0.78, '#FF7A1E'], [0.84, '#FFB300'],
                    [0.90, '#FFD300'], [0.95, '#F8F000'], [1.00, '#FFF443']
                ]
            },
            night: {
                contrast: 1.10,
                stops: [
                    [0.00, '#020006'], [0.07, '#12002E'], [0.14, '#260050'],
                    [0.21, '#3E007A'], [0.28, '#5A00A0'], [0.35, '#7800C4'],
                    [0.42, '#9800E0'], [0.49, '#B800E8'], [0.56, '#D000E0'],
                    [0.63, '#D800C0'], [0.70, '#A020D8'], [0.77, '#6A3AE0'],
                    [0.84, '#2A78E0'], [0.90, '#00B0E0'], [0.96, '#3FD8E8'],
                    [1.00, '#B0F4FA']
                ]
            }
        },
        // C：日間＝亮綠介面／深藍字；夜間＝深藍介面／亮綠字
        // C：日間＝深青→青→亮綠（灰綠介面／深藍字）；夜間＝深藍→藍→青→霓虹綠（藍介面／亮綠字）
        // C：色階刻意貼近介面（日間灰綠 #9CB9A4 / 夜間深藍 + 亮綠）
        // C：草綠主調，第八階起往暖紅過渡（只影響中高調，不淹陰影）
        // C：草綠主調，第八階後硬切正紅／深紅（高對比）
        // C：草綠主調，第八階後硬切暗紅
        'cyber-c': {
            day: {
                contrast: 1.12,
                stops: [
                    [0.00, '#061420'], [0.07, '#0B2530'], [0.13, '#12323A'],
                    [0.19, '#124E50'], [0.24, '#186A58'], [0.30, '#228A64'],
                    [0.36, '#35A470'], [0.42, '#57A874'], [0.48, '#6FAE5E'],
                    [0.54, '#86B452'], [0.60, '#A0B84E'], [0.66, '#B8B84A'],
                    [0.70, '#8E0026'], [0.76, '#6E0014'], [0.82, '#860020'],
                    [0.88, '#9E0028'], [0.94, '#B40030'], [1.00, '#C40038']
                ]
            },
            night: {
                contrast: 1.14,
                stops: [
                    [0.00, '#01040B'], [0.07, '#04101F'], [0.13, '#061830'],
                    [0.19, '#0A2646'], [0.24, '#0E365E'], [0.30, '#144A78'],
                    [0.37, '#1C6090'], [0.44, '#2A78A0'], [0.50, '#3E90A8'],
                    [0.56, '#58A8AA'], [0.62, '#6FB878'], [0.68, '#8CC44E'],
                    [0.72, '#8E0026'], [0.78, '#680014'], [0.84, '#82001E'],
                    [0.90, '#9A0028'], [0.95, '#B00032'], [1.00, '#C0003A']
                ]
            }
        }
    };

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
                // 舊版的 CRT 掃描線（effect 1）已移除，回退為無效果
                if (parsed.effect === 1) {
                    parsed.effect = 0;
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

    /* ================== 色譜運算 ================== */

    const hexToRgb = (hex) => [
        parseInt(hex.slice(1, 3), 16),
        parseInt(hex.slice(3, 5), 16),
        parseInt(hex.slice(5, 7), 16)
    ];

    // 把 stops 的 HEX 預先轉成 RGB，避免每次量化都重新解析
    const compiledRamps = {};
    Object.keys(CYBER_RAMPS).forEach((key) => {
        compiledRamps[key] = {};
        ['day', 'night'].forEach((mode) => {
            const def = CYBER_RAMPS[key][mode];
            compiledRamps[key][mode] = {
                contrast: def.contrast,
                stops: def.stops.map(([pos, hex]) => [pos, hexToRgb(hex)])
            };
        });
    });

    // 色調曲線：讓中間調往亮部或暗部集中，加強「階梯」的戲劇感
    const toneCurve = (x, contrast) => {
        if (contrast === 1) return x;
        if (contrast > 1) return Math.min(1, Math.max(0, 0.5 + (x - 0.5) * contrast));
        return Math.min(1, Math.max(0, Math.pow(x, contrast)));
    };

    // 在階梯上取樣：t=0 最暗、t=1 最亮
    const sampleRamp = (stops, t) => {
        if (t <= stops[0][0]) return stops[0][1];
        for (let i = 1; i < stops.length; i++) {
            if (t <= stops[i][0]) {
                const [p0, c0] = stops[i - 1];
                const [p1, c1] = stops[i];
                const f = p1 === p0 ? 0 : (t - p0) / (p1 - p0);
                return [
                    c0[0] + (c1[0] - c0[0]) * f,
                    c0[1] + (c1[1] - c0[1]) * f,
                    c0[2] + (c1[2] - c0[2]) * f
                ];
            }
        }
        return stops[stops.length - 1][1];
    };

    // 產生 N 級離散表：每級取樣該級中間亮度對應的顏色
    const buildRampTable = (ramp, count) => {
        const table = { r: [], g: [], b: [] };
        for (let i = 0; i < count; i++) {
            const t = toneCurve((i + 0.5) / count, ramp.contrast);
            const [r, g, b] = sampleRamp(ramp.stops, t);
            table.r.push(+(r / 255).toFixed(4));
            table.g.push(+(g / 255).toFixed(4));
            table.b.push(+(b / 255).toFixed(4));
        }
        return table;
    };

    const renderDiscreteFilter = (id, pixelationEffect, inputSource, table) => `
        <filter id="${id}" color-interpolation-filters="sRGB">
            ${pixelationEffect}
            <feColorMatrix type="saturate" values="0" in="${inputSource}" result="mono"/>
            <feComponentTransfer in="mono">
                <feFuncR type="discrete" tableValues="${table.r.join(' ')}"/>
                <feFuncG type="discrete" tableValues="${table.g.join(' ')}"/>
                <feFuncB type="discrete" tableValues="${table.b.join(' ')}"/>
            </feComponentTransfer>
        </filter>`;

    function buildFilter(levels, effect, color) {
        if (levels === 0) return '';
        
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

        // ---- Cyberpunk 2077：日 / 夜 兩條多色相階梯 ----
        const cyber = compiledRamps[color];
        if (cyber) {
            const dayTable = buildRampTable(cyber.day, levels);
            const nightTable = buildRampTable(cyber.night, levels);

            // #orange8bit 保留為日間版本（舊有直接引用時的後備）
            return [
                renderDiscreteFilter('orange8bit', pixelationEffect, inputSource, dayTable),
                renderDiscreteFilter('orange8bitDay', pixelationEffect, inputSource, dayTable),
                renderDiscreteFilter('orange8bitNight', pixelationEffect, inputSource, nightTable)
            ].join('');
        }

        const colorConfig = COLORS[color] || COLORS.orange;
        let l = LEVELS[levels];
        
        let g, b;
        
        if (color === 'black-white') {
            g = l.map(v => +v.toFixed(3));
            b = l.map(v => +v.toFixed(3));
        } else {
            g = l.map(v => +(v * colorConfig.gRatio).toFixed(3));
            b = l.map(v => +(v * colorConfig.bRatio).toFixed(3));
            l = l.map(v => +(v * colorConfig.rBase).toFixed(3));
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

        // 舊版殘留屬性一律清掉：日夜由網站主題決定，CRT 掃描線效果已移除
        document.documentElement.removeAttribute('data-cyber-time');
        document.documentElement.removeAttribute('data-scanlines-effect');

        if (config.scope === 0) {
            svg.innerHTML = '';
            document.documentElement.removeAttribute('data-orange-filter');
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
            
            document.documentElement.removeAttribute('data-grid-effect');
            document.documentElement.removeAttribute('data-dotgrid-effect');
            document.documentElement.removeAttribute('data-pixelation-effect');
            document.documentElement.removeAttribute('data-pixel-diag-grid-effect');
            
            if (config.effect === 2) {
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
                    <option value="0">Filter Off</option>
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
                    <option value="black-white">B &amp; W</option>
                    <option value="cyber-a">Cyberpunk2077-A</option>
                    <option value="cyber-b">Cyberpunk2077-B</option>
                    <option value="cyber-c">Cyberpunk2077-C</option>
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
