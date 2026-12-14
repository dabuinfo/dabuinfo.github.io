(function(global) {
    "use strict";

    var COORDS = {
        "hildesheim": [52.1548, 9.9580], "kreis hildesheim": [52.1548, 9.9580], "hildesheim kreis": [52.1548, 9.9580],
        "landkreis hildesheim": [52.1548, 9.9580],
        "höxter": [51.7167, 9.2500], "kreis höxter": [51.7167, 9.2500], "höxter kreis": [51.7167, 9.2500],
        "hoexter": [51.7167, 9.2500], "kreis hoexter": [51.7167, 9.2500], "hoexter kreis": [51.7167, 9.2500],
        "aldenhoven": [50.8953, 6.2825], "alpen": [51.5750, 6.5122], "altena": [51.2981, 7.6719],
        "altenkirchen (westerwald)": [50.6868, 7.6496], "altmarkkreis-salzwedel": [52.8536, 11.1558],
        "alzey-worms": [49.7431, 8.1172], "amberg": [49.4447, 11.8583],
        "augsburg kreis": [48.4000, 10.6500], "kreis augsburg": [48.4000, 10.6500],
        "augsburg stadt": [48.3705, 10.8978], "stadt augsburg": [48.3705, 10.8978], "augsburg": [48.3705, 10.8978],
        "bad homburg": [50.2281, 8.6103], "bad münstereifel": [50.5564, 6.7628], "bad-münstereifel": [50.5564, 6.7628],
        "bad-munstereifel": [50.5564, 6.7628], "bad orb": [50.2264, 9.3469], "bad soden-salmünster": [50.2861, 9.3667],
        "bad-kreuznach": [49.8456, 7.8653], "balve": [51.3325, 7.8647], "bamberg": [49.8988, 10.9028],
        "barnim": [52.8333, 13.7000], "bayreuth": [49.9456, 11.5714], "bedburg": [50.9983, 6.5786],
        "bedburg-hau": [51.7619, 6.1831], "bergstraße": [49.6333, 8.6500], "berlin": [52.5200, 13.4050],
        "bernkastel-wittlich": [49.9833, 6.8833], "biebergemünd": [50.1833, 9.2833], "blankenheim": [50.4578, 6.6492],
        "bonn": [50.7374, 7.0982], "borken": [51.8436, 6.8583], "kreis borken": [51.8436, 6.8583], "borken kreis": [51.8436, 6.8583],
        "böblingen": [48.6853, 9.0134], "braunschweig": [52.2689, 10.5268],
        "breckerfeld": [51.2611, 7.4667], "bruchköbel": [50.1810, 8.9210], "brühl": [50.8286, 6.9042], "burgenland": [51.1500, 11.8500],
        "calw": [48.7144, 8.7403], "cochem-zell": [50.1472, 7.1667], "dahlem": [50.3833, 6.5500],
        "diepholz": [52.6067, 8.3719], "dinslaken": [51.5647, 6.7328], "dormagen": [51.0964, 6.8394], "dortmund": [51.5136, 7.4653],
        "dülmen": [51.8308, 7.2783],
        "düren": [50.8022, 6.4839], "kreis düren": [50.8022, 6.4839], "düren kreis": [50.8022, 6.4839],
        "dueren": [50.8022, 6.4839], "kreis dueren": [50.8022, 6.4839], "dueren kreis": [50.8022, 6.4839],
        "düsseldorf": [51.2277, 6.7735], "eifelkreis bitburg-prüm": [50.0000, 6.4500],
        "elbe-elster": [51.6167, 13.4333], "emmerich am rhein": [51.8344, 6.2447], "emsland": [52.8333, 7.3333],
        "ennepetal": [51.2989, 7.3556], "enzkreis": [48.9167, 8.7500], "eppstein": [50.1408, 8.3908],
        "erftstadt": [50.8147, 6.7869], "erkrath": [51.2242, 6.9142], "eschwege": [51.1878, 10.0558],
        "esslingen": [48.7408, 9.3242],
        "euskirchen": [50.6606, 6.7872], "euskirchen stadt": [50.6606, 6.7872], "stadt euskirchen": [50.6606, 6.7872],
        "euskirchen kreis": [50.5333, 6.6667], "kreis euskirchen": [50.5333, 6.6667],
        "flörsbachtal": [50.1333, 9.4333], "frankfurt": [50.1109, 8.6821],
        "freigericht": [50.1425, 9.1239], "freudenstadt": [48.4633, 8.4116], "friedrichsdorf": [50.2567, 8.6417],
        "fulda": [50.5558, 9.6808], "fulda stadt": [50.5558, 9.6808], "fulda miasto": [50.5558, 9.6808], "fürth": [49.4772, 10.9886], "geilenkirchen": [50.9650, 6.1197],
        "geldern": [51.5186, 6.3228], "gelnhausen": [50.2047, 9.1897],
        "giessen": [50.5872, 8.6755], "giessen stadt": [50.5872, 8.6755], "stadt giessen": [50.5872, 8.6755],
        "gifhorn": [52.4886, 10.5469], "glashütten": [50.2170, 8.3990], "goch": [51.6833, 6.1667],
        "göttingen": [51.5413, 9.9158], "gräfelfing": [48.1189, 11.4297], "grävenwiesbach": [50.3910, 8.4630],
        "grefrath": [51.3386, 6.3458], "grevenbroich": [51.0883, 6.5878],
        "gross-gerau": [49.9214, 8.4833], "gründau": [50.2333, 9.1333], "haan": [51.1931, 7.0131],
        "hamminkeln": [51.7333, 6.5897], "hannover": [52.3759, 9.7320], "harburg": [53.3333, 9.9667], "hasselroth": [50.1667, 9.1000],
        "heidekreis": [52.9500, 9.7500],
        "heidelberg": [49.3988, 8.6724], "heilbronn": [49.1403, 9.2200], "heilbronn landkreis": [49.1403, 9.2200], "heiligenhaus": [51.3267, 6.9733],
        "heinsberg": [51.0633, 6.0967], "kreis heinsberg": [51.0633, 6.0967], "heinsberg kreis": [51.0633, 6.0967],
        "hellenthal": [50.4833, 6.4333], "hersfeld-rotenburg": [50.8667, 9.7167],
        "hochtaunuskreis": [50.2833, 8.5333], "hochtaunus": [50.2833, 8.5333], "holzminden": [51.8286, 9.4478],
        "hückelhoven": [51.0608, 6.2208], "hünxe": [51.6425, 6.7681], "huenxe": [51.6425, 6.7681], "hürth": [50.8750, 6.8706], "iserlohn": [51.3842, 7.6833],
        "issum": [51.5369, 6.4264], "jossgrund": [50.1833, 9.4500], "jüchen": [51.1000, 6.5000],
        "jülich": [50.9222, 6.3606], "kaarst": [51.2269, 6.6214], "kall": [50.5408, 6.5511],
        "kamp-lintfort": [51.5036, 6.5408],
        "karlsruhe": [49.0069, 8.4037], "karlsruhe kreis": [49.0069, 8.5200], "kreis karlsruhe": [49.0069, 8.5200],
        "karlsruhe stadt": [49.0069, 8.4037], "stadt karlsruhe": [49.0069, 8.4037],
        "kerken": [51.4667, 6.3833], "kevelaer": [51.5833, 6.2500], "kirchheim": [48.1764, 11.7553],
        "kleve": [51.7890, 6.1380], "kreis kleve": [51.7890, 6.1380], "kleve kreis": [51.7890, 6.1380],
        "koblenz": [50.3569, 7.5890], "konstanz": [47.6779, 9.1732], "korschenbroich": [51.1906, 6.5133], "köln": [50.9375, 6.9603],
        "krefeld": [51.3388, 6.5853], "kulmbach": [50.1075, 11.4553], "lahn-dill-kreis": [50.6167, 8.4000], "leipzig": [51.3397, 12.3731],
        "leverkusen": [51.0459, 7.0192], "liederbach": [50.1167, 8.5167], "limburg-weilburg": [50.3833, 8.1833],
        "linsengericht": [50.1833, 9.2167], "lübeck": [53.8655, 10.6866], "ludwigsburg": [48.8974, 9.1918],
        "lüneburg": [53.2464, 10.4116],
        "main-taunus-kreis": [50.0833, 8.4500], "main-taunus kreis": [50.0833, 8.4500], "kreis main-taunus": [50.0833, 8.4500],
        "main-kinzig-kreis": [50.2167, 9.2833], "main-kinzig kreis": [50.2167, 9.2833], "kreis main-kinzig": [50.2167, 9.2833],
        "märkischer kreis": [51.2167, 7.6333], "kreis märkischer": [51.2167, 7.6333], "märkischer": [51.2167, 7.6333],
        "maerkischer kreis": [51.2167, 7.6333], "maerkischer": [51.2167, 7.6333],
        "mayen-koblenz": [50.3569, 7.3789], "mechernich": [50.5953, 6.6528], "meerbusch": [51.2647, 6.6694],
        "menden": [51.4367, 7.7944], "merzenich": [50.8283, 6.5261], "mettmann": [51.2500, 6.9667], "kreis mettmann": [51.2500, 6.9667], "mettmann kreis": [51.2500, 6.9667],
        "moers": [51.4508, 6.6264], "monachium-południowy wschód": [48.0667, 11.6833], "münchen landkreis": [48.0667, 11.6833], "monheim am rhein": [51.0917, 6.8917],
        "münster": [51.9607, 7.6261], "nachrodt-wiblingwerde": [51.3333, 7.6333], "nettetal": [51.3167, 6.2833],
        "neu-anspach": [50.2960, 8.5080], "neukirchen-vluyn": [51.4428, 6.5583],
        "neuss": [51.2003, 6.6939], "rhein-kreis neuss": [51.1500, 6.6167], "rhein kreis neuss": [51.1500, 6.6167],
        "kreis neuss": [51.1500, 6.6167], "neuss kreis": [51.1500, 6.6167],
        "neustadt a.d. waldnaab": [49.7303, 12.1725],
        "neuwied": [50.4427, 7.4616], "kreis neuwied": [50.4427, 7.4616], "neuwied kreis": [50.4427, 7.4616],
        "nidderau": [50.2442, 8.9056], "niederdorfelden": [50.1940, 8.7970],
        "nordsachsen": [51.4833, 12.8333], "oberberg": [51.0333, 7.5500],
        "oder-spree": [52.2333, 14.2500], "olpe": [51.0289, 7.8447], "kreis olpe": [51.0289, 7.8447], "olpe kreis": [51.0289, 7.8447],
        "ortenau": [48.4688, 7.9427], "osnabrück": [52.2799, 8.0472], "plettenberg": [51.2167, 7.8667], "pulheim": [50.9997, 6.8047],
        "ratingen": [51.2967, 6.8481], "rees": [51.7619, 6.3986], "regensburg": [49.0134, 12.1016],
        "rendsburg-eckernförde": [54.3000, 9.6667], "rendsburg-eckenförde": [54.3000, 9.6667], "rhein-erft-kreis": [50.9167, 6.6333], "rheinberg": [51.5456, 6.6022],
        "rhein-lahn": [50.3333, 7.8333], "rhein-lahn-kreis": [50.3333, 7.8333],
        "rhein-neckar-kreis": [49.3333, 8.7000], "rhein-sieg": [50.7833, 7.2167], "rhein-sieg-kreis": [50.7833, 7.2167],
        "rheingau-taunus": [50.1500, 8.0833], "rheinisch-bergischer": [51.0167, 7.2167], "rheurdt": [51.4667, 6.4667],
        "rodenbach": [50.1469, 9.0278], "rommerskirchen": [51.0347, 6.6875], "ronneburg": [50.2289, 9.0578],
        "schermbeck": [51.6936, 6.8719], "schleiden": [50.5289, 6.4739], "schlüchtern": [50.3478, 9.5256],
        "schmitten": [50.2690, 8.4450], "schmitten am taunus": [50.2690, 8.4450], "schmitten im taunus": [50.2690, 8.4450],
        "schöneck": [50.2050, 8.8380], "schwalbach": [50.1517, 8.5342],
        "schwalm-eder-kreis": [51.0500, 9.3500],
        "schwedt/oder": [53.0633, 14.2828], "selfkant": [51.0167, 5.9167], "siegen-wittgenstein": [50.9000, 8.1500], "sinntal": [50.2833, 9.6333],
        "solingen": [51.1714, 7.0847], "sonsbeck": [51.6108, 6.3683], "spree-neiße": [51.7167, 14.5000],
        "sprockhövel": [51.3689, 7.2514], "stade": [53.6008, 9.4756], "steinbach": [50.1680, 8.5710],
        "straelen": [51.4447, 6.2625], "straubing-bogen": [48.8833, 12.5667], "tönisvorst": [51.3208, 6.4931],
        "trier-saarburg": [49.6456, 6.5750], "trier-stadt": [49.7567, 6.6414], "tübingen": [48.5216, 9.0576],
        "tuttlingen": [47.9844, 8.8189], "übach-palenberg": [50.9197, 6.1186], "uedem": [51.6667, 6.2833],
        "unna": [51.5347, 7.6889], "unna kreis": [51.5347, 7.6889], "usingen": [50.3350, 8.5350],
        "viersen": [51.2558, 6.3917], "kreis viersen": [51.2558, 6.3917], "viersen kreis": [51.2558, 6.3917],
        "voerde": [51.5989, 6.6853], "voerde (niederrhein)": [51.5989, 6.6853], "vulkaneifel": [50.2000, 6.8333],
        "walldorf-mörfelden": [49.9890, 8.5660], "weeze": [51.6264, 6.1956], "wehrheim": [50.3040, 8.5710],
        "weilerswist": [50.7606, 6.8367], "weilrod": [50.3510, 8.3870],
        "werdohl": [51.2589, 7.7619], "werra-meissner": [51.2167, 9.9333],
        "wesel": [51.6586, 6.6175], "kreis wesel": [51.6586, 6.6175], "wesel kreis": [51.6586, 6.6175],
        "wesseling": [50.8258, 6.9744], "westerwald": [50.4350, 7.8286], "westerwaldkreis": [50.4350, 7.8286], "kreis westerwald": [50.4350, 7.8286], "westerwald kreis": [50.4350, 7.8286], "wiesbaden-naurod": [50.1306, 8.3039],
        "willich": [51.2631, 6.5489], "wolfsburg": [52.4227, 10.7865], "wülfrath": [51.2825, 7.0375], "wuppertal": [51.2562, 7.1508],
        "xanten": [51.6617, 6.4528], "zollernalb": [48.2725, 8.9567], "zülpich": [50.6908, 6.6492],
        "bodensee": [47.7200, 9.4700], "bodenseekreis": [47.7200, 9.4700], "kreis bodensee": [47.7200, 9.4700],
        "kelkheim am taunus": [50.1378, 8.4528], "kelkheim (taunus)": [50.1378, 8.4528],
        "königstein am taunus": [50.1831, 8.4644], "königstein (taunus)": [50.1831, 8.4644],
        "kronberg am taunus": [50.1808, 8.5086], "kronberg": [50.1808, 8.5086], "kronberg im taunus": [50.1808, 8.5086],
        "oberursel am taunus": [50.2014, 8.5772], "oberursel (taunus)": [50.2014, 8.5772],
        "flörsheim am main": [50.0125, 8.4289],
        "hattersheim am main": [50.0706, 8.4864], "hattersheim": [50.0706, 8.4864],
        "hofheim am taunus": [50.0864, 8.4447],
        "schwalbach am taunus": [50.1517, 8.5342],
        "liederbach am taunus": [50.1167, 8.5167],
        "ahrweiler": [50.5417, 7.0950]
    };

    function normalizeRegionCoordKey(str) {
        return String(str || "")
            .toLowerCase()
            .replace(/[\u2010-\u2015\-]/g, "-")
            .replace(/\s+/g, " ")
            .trim();
    }

    function lookupRegionCoords(key) {
        var norm = normalizeRegionCoordKey(key);
        if (!norm) return null;
        if (COORDS[norm]) return COORDS[norm];
        var base = norm.replace(/\b(kreis|stadt)\b/g, "").replace(/\s+/g, " ").trim();
        if (base && COORDS[base]) return COORDS[base];
        if (base && COORDS["kreis " + base]) return COORDS["kreis " + base];
        if (base && COORDS[base + " kreis"]) return COORDS[base + " kreis"];
        if (base && COORDS[base + " stadt"]) return COORDS[base + " stadt"];
        return null;
    }

    function getDabuRegionDistanceKm(keyA, keyB) {
        var cA = lookupRegionCoords(keyA);
        var cB = lookupRegionCoords(keyB);
        if (!cA || !cB) return Infinity;
        var R = 6371;
        var dLat = (cB[0] - cA[0]) * Math.PI / 180;
        var dLon = (cB[1] - cA[1]) * Math.PI / 180;
        var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(cA[0] * Math.PI / 180) * Math.cos(cB[0] * Math.PI / 180) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
        return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }

    global.DABU_REGION_COORDS = COORDS;
    global.getDabuRegionDistanceKm = getDabuRegionDistanceKm;
})(window);
