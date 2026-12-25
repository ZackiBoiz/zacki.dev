document.addEventListener("DOMContentLoaded", async () => {
    function gcd(a, b) {
        a = Math.abs(a); b = Math.abs(b);
        while (b) {
            const t = b;
            b = a % b;
            a = t;
        }
        return a || 1;
    }

    function schlafli(V, S) {
        const full = `{${V}/${S}}`;

        // canonical step: use K = S % V, then the smaller of K and V-K when nonzero
        const K = S % V;
        const comp = (K === 0) ? 0 : (V - K);
        let canonicalStep = K;
        if (comp !== 0 && comp < K) canonicalStep = comp;
        if (canonicalStep === 0) canonicalStep = K; // keep 0 if degenerate

        const g = gcd(V, canonicalStep || K);
        const Vp = V / g;
        const Sp = (canonicalStep || K) / g;

        function polygonName(n) {
            switch (n) { // simple replace; this isnt fully accurate, will do later
                case 3: return "triangle";
                case 4: return "square";
                case 7: return "septagon";
                case 9: return "nonagon";
                default: return numberToGreekPrefix(n) + "gon";
            }
        }

        let abbrev;

        if (Sp === 0) {
            abbrev = full;
        } else if (g > 1) {
            if (Sp === 1) abbrev = `${g}{${Vp}}`;
            else abbrev = `${g}{${Vp}/${Sp}}`;
        } else {
            if (Sp === 1) {
                abbrev = polygonName(Vp);
            } else {
                abbrev = `{${V}/${canonicalStep}}`;
            }
        }

        return { full, abbrev, g, Vp, Sp, canonicalStep };
    }

    function updateValues() {
        $canvas.width = window.innerWidth;
        $canvas.height = window.innerHeight * 0.8;

        vertices = Math.max(3, parseInt($vertices.value) || 3);
        step = Math.min(vertices, parseInt($step.value) || 1);
        radius = Math.min(Math.floor($canvas.height / 2), Math.max(10, parseInt($radius.value) || 150));

        $step.setAttribute("max", vertices);
        $step.value = Math.min(step, vertices);
        $radius.setAttribute("max", Math.floor($canvas.height / 2));

        $vertices.value = vertices;
        $step.value = step;
        $radius.value = radius;

        drawPolygram(ctx, { vertices, step, radius });
    }

    function clearCanvas(ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
    }

    function drawPolygram(ctx, opts = {}) {
        function drawPointAt(index, size, color) {
            const p = positions[index];
            ctx.fillStyle = color;
            ctx.fillRect(p.x - size / 2, p.y - size / 2, size, size);
        }

        function drawLineBetween(aIdx, bIdx) {
            const a = positions[aIdx];
            const b = positions[bIdx];
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
        }

        function drawVisitLabel(index, color) {
            const p = positions[index];
            ctx.fillStyle = color;
            ctx.font = `${pointSize * 2}px Arial`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            const labelRadius = R * 1.25;
            ctx.fillText(String(p.visitOrder), dx + labelRadius * Math.cos(p.angle), dy + labelRadius * Math.sin(p.angle));
        }

        const V = Math.max(0, Number(opts.vertices) || 0);
        const S = Math.max(0, Math.floor(Number(opts.step) || 0));
        const R = Math.max(0, Number(opts.radius) || 0);
        const untouched = new Array(V).fill(true);
        const positions = new Array(V);

        if (V === 0 || R === 0) {
            clearCanvas(ctx);
            return;
        }
        clearCanvas(ctx);

        const dx = $canvas.width / 2;
        const dy = $canvas.height / 2;
        const pointSize = 8;

        ctx.strokeStyle = "#ff0000";
        ctx.beginPath();
        ctx.arc(dx, dy, R, 0, Math.TAU);
        ctx.stroke();

        for (let i = 0; i < V; i++) {
            const angle = Math.TAU / V * i - (Math.PI / 2); // center at top
            positions[i] = {
                x: dx + R * Math.cos(angle),
                y: dy + R * Math.sin(angle),
                angle: angle,
                visitOrder: null
            };
            // drawPointAt(i, pointSize, "#00ff00");
        }

        ctx.strokeStyle = "#0000ff";
        ctx.lineWidth = 2;
        let visitCount = 0;
        for (let start = 0; start < V; start++) {
            if (!untouched[start]) continue;

            let pointer = start;
            const visitedThisCycle = [];

            untouched[pointer] = false;
            visitedThisCycle.push(pointer);
            positions[pointer].visitOrder = ++visitCount;
            drawPointAt(pointer, pointSize, "#00ff00");
            drawVisitLabel(pointer, "#ffff00");

            const step = S % V;
            if (step === 0) continue;

            while (true) {
                const next = (pointer + step) % V;
                drawLineBetween(pointer, next);
                if (positions[next].visitOrder === null) {
                    positions[next].visitOrder = ++visitCount;
                    drawPointAt(next, pointSize, "#00ff00");
                    drawVisitLabel(next, "#ff00ff");
                }

                if (!untouched[next]) break;

                untouched[next] = false;
                visitedThisCycle.push(next);

                pointer = next;
                if (pointer === start) break;
            }
        }

        ctx.fillStyle = "#00ffff";
        ctx.font = `${Math.max(14, Math.floor(pointSize * 2))}px Arial`;
        ctx.textAlign = "center";
        ctx.textBaseline = "alphabetic"; // default

        const symbols = schlafli(V, S);
        const greek = numberToGreekPrefix(V) + "gram";

        ctx.fillText(greek, dx, dy + radius * 1.5);
        ctx.fillStyle = "#ffffff";
        ctx.fillText(symbols.full, dx, dy + radius * 1.65);
        ctx.fillStyle = "#ffff00";
        ctx.font = `${Math.max(12, Math.floor(pointSize * 1.5))}px Arial`;
        ctx.fillText(symbols.abbrev, dx, dy + radius * 1.75);
    }

    // Modified from https://minersphere.lunarsphere.net/index/numeralprefix/
    // This function is licensed under CC BY-SA 4.0
    function numberToGreekPrefix(strnumber) {
        const table = {
            "20only": ["mēdeno", "mono", "di", "tri", "tetra", "penta", "hexa", "hepta", "octa", "ennea"],
            "20": ["", "hena", "di", "tri", "tetra", "penta", "hexa", "hepta", "octa", "ennea",
                "deca", "hendeca", "dōdeca", "trideca", "tetradeca", "pentadeca", "hexadeca", "heptadeca", "octadeca", "enneadeca"],
            "20myria": ["", "hena", "dis", "tris", "tetra", "penta", "hexa", "hepta", "octa", "ennea",
                "deca", "hendeca", "dōdeca", "trideca", "tetradeca", "pentadeca", "hexadeca", "heptadeca", "octadeca", "enneadeca"],
            "tenstrue": ["", "", "icosa", "triaconta", "tessaraconta", "pentēconta", "hexēconta", "hebdomēconta", "ogdoēconta", "enenēconta"],
            "tensfalse": ["", "", "icosi", "triaconta", "tetraconta", "pentaconta", "hexaconta", "heptaconta", "octaconta", "enneaconta"],
            "hundredstrue": ["", "hecaton", "diācosi", "triācosi", "tetracosi", "pentacosi", "hexacosi", "heptacosi", "octacosi", "enacosi"],
            "hundredsfalse": ["", "hecaton", "diācosi", "triācosi", "tetracosi", "pentacosi", "hexacosi", "heptacosi", "octacosi", "enneacosi"],
            "thousands": ["", "chīlia", "dischīlia", "trischīlia", "tetrachīlia", "pentachīlia", "hexachīlia", "heptachīlia", "octachīlia", "enneachīlia"],
            "myriades": ["", "mȳria", "dȳria", "trȳria", "tetrȳria", "pentȳria", "hexȳria", "heptȳria", "octȳria", "enneȳria", "decȳria", "henȳdecȳria", "dȳdecȳria", "trȳdecȳria", "tetrȳdecȳria", "pentȳdecȳria", "hexȳdecȳria", "heptȳdecȳria", "octȳdecȳria", "enneȳdecȳria", "icosȳria"],
            "siprefixes": ["", "chilia", "mega", "giga", "tera", "peta", "exa", "zetta", "yotta", "ronna", "quetta", "vendeka", "udeka"],
        };

        strnumber = strnumber.toString().replaceAll(/^0*/g, "");
        const separator = ".";

        let number = [];
        for (strnum of strnumber) {
            number.push(Number(strnum));
        }

        number.reverse();

        function thousands(number, ismyria, islone) {
            let result = [];
            number = number.concat([0, 0, 0, 0]).slice(0, 4)

            if (number[3] > 0) // thousands' place
                result.push(table["thousands"][number[3]]);

            if (number[2] > 0) {
                result.push(table["hundredstrue"][number[2]]);
            }

            if (number[1] > 1) { // tens' place
                if (number[1] == 2 && number[0] != 0) { // icosi-icosa distinction
                    result.push(table["tensfalse"][number[1]]);
                } else {
                    result.push(table["tenstrue"][number[1]]);
                }

                if (number[0] >= 1) {
                    if (ismyria) {
                        result.push(table["20myria"][number[0]]);
                    }
                    else {
                        result.push(table["20"][number[0]]);
                    }
                }
            }

            if (number[1] <= 1) { // units' place
                if (number[1] != 0 || number[0] != 0) { // only if the end isn't 00
                    if (ismyria) {
                        if (10 * number[1] + number[0] >= 2) {
                            result.push(table["20myria"][10 * number[1] + number[0]]);
                        }
                    } else if (islone && number[1] + number[2] + number[3] == 0) {
                        result.push(table["20only"][number[0]]);
                    } else {
                        result.push(table["20"][10 * number[1] + number[0]]);
                    }
                } else if (islone && number[2] == 0) {
                    result.push(table["20only"][0]);
                }
            }

            return result;
        }

        let result = [];
        const islone = number.length <= 4;
        result = thousands(number.slice(0, 4), false, islone);
        number = number.slice(4);

        for (let i = 0; number.length > 0; i++) {
            if (number[0] + number[1] + number[2] + number[3] != 0) {
                result = thousands(number.slice(0, 4), true, false).concat(table["myriades"][i + 1], result);
            }
            number = number.slice(4);
        }

        result = result.join(separator)
            .replaceAll(/[aeiouαειοΟυ]\.(?=[aeiouαειοΟυ])/g, separator)
            .replaceAll("Ο", "οι")
            /*.replaceAll("ο"+separator+"ι", "ο"+separator+"ϊ")
            .replaceAll("ε"+separator+"ι", "ε"+separator+"ϊ")
            .replaceAll("α"+separator+"ι", "α"+separator+"ϊ")*/;

        result = result
            .replaceAll("oē", "oë")
            .replaceAll("ā", "a")
            .replaceAll("ē", "e")
            .replaceAll("ī", "i")
            .replaceAll("ō", "o")
            .replaceAll("ū", "u")
            .replaceAll("ȳ", "y")
            .replaceAll("ᾱ", "α")
            .replaceAll("ῑ", "ι")
            .replaceAll("ῡ", "υ");

        // return result.replaceAll(separator, "<wbr/>");
        return result.replaceAll(separator, "");
    }

    Math.TAU = 2 * Math.PI;

    const $canvas = document.querySelector("#canvas");
    const $vertices = document.querySelector("#vertices");
    const $step = document.querySelector("#step");
    const $radius = document.querySelector("#radius");
    const ctx = $canvas.getContext("2d");

    let vertices = 0;
    let step = 0;
    let radius = 0;
    updateValues();

    $vertices.addEventListener("change", function (e) {
        updateValues();
    });
    $step.addEventListener("change", function (e) {
        updateValues();
    });
    $radius.addEventListener("change", function (e) {
        updateValues();
    });

    window.addEventListener("resize", () => {
        updateValues();
    });
});