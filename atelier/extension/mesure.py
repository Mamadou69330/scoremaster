import sys, time, json
from playwright.sync_api import sync_playwright
URL = sys.argv[1]
with sync_playwright() as p:
    try: nav = p.chromium.launch()
    except Exception: nav = p.chromium.launch(channel='chrome')
    ctx = nav.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, service_workers='block')
    page = ctx.new_page()
    err = []
    page.on('console', lambda m: err.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: err.append(str(e)))
    # téléphone moyen : processeur ralenti 4 fois
    cdp = ctx.new_cdp_session(page)
    cdp.send('Emulation.setCPUThrottlingRate', {'rate': 4})
    t0 = time.time(); page.goto(URL); page.wait_for_selector('.tuile svg.dessin'); t1 = time.time()
    page.wait_for_timeout(400)
    res = {'premier_affichage_s': round(t1 - t0, 2), 'tuiles': page.locator('.tuile').count(),
           'dessinees_ouverture': page.locator('.tuile svg.dessin').count(),
           'noeuds_dom': page.evaluate('document.querySelectorAll("*").length'),
           'hauteur_page': page.evaluate('document.documentElement.scrollHeight')}
    # défilement : mesurer les images longues pendant une descente continue
    longues = page.evaluate('''async () => {
      const d = []; let dernier = performance.now(); let fini = false;
      const tic = (t) => { d.push(t - dernier); dernier = t; if (!fini) requestAnimationFrame(tic); };
      requestAnimationFrame(tic);
      const el = document.scrollingElement; const max = el.scrollHeight - innerHeight;
      const debut = performance.now(); const duree = 6000;
      await new Promise((ok) => { const pas = () => { const k = Math.min(1, (performance.now() - debut) / duree);
        el.scrollTop = max * k; if (k < 1) requestAnimationFrame(pas); else ok(); }; pas(); });
      fini = true; d.sort((a, b) => a - b);
      return { images: d.length, mediane: d[Math.floor(d.length / 2)], p95: d[Math.floor(d.length * 0.95)], pire: d[d.length - 1], plus50ms: d.filter((x) => x > 50).length };
    }''')
    res['defilement'] = {k: round(v, 1) for k, v in longues.items()}
    res['dessinees_fin'] = page.locator('.tuile svg.dessin').count()
    # recherche : temps de filtre sur une lettre
    champ = page.locator('input[type=search], input.recherche, .recherche input').first
    page.evaluate('document.scrollingElement.scrollTop = 0')
    t = time.time(); champ.fill('a'); page.wait_for_timeout(50); res['recherche_a_s'] = round(time.time() - t - 0.05, 2)
    res['resultats_a'] = page.locator('.tuile:visible').count()
    t = time.time(); champ.fill('azul'); page.wait_for_timeout(50); res['recherche_azul_s'] = round(time.time() - t - 0.05, 2)
    res['erreurs'] = err[:5]
    print(json.dumps(res, ensure_ascii=False))
    nav.close()
