"""Exercise the local public build with no network or listening socket.

An intercepted test origin gives the unmodified modules and standalone Atlas
real relative URLs. The one-star catalogue fixture is used for partial checkouts.
"""
import mimetypes
import os
from pathlib import Path
from urllib.parse import unquote, urlsplit

from playwright.sync_api import sync_playwright

PUBLIC = Path(__file__).resolve().parents[1] / "public"
ORIGIN = "https://horonom.test"
FIXTURE = Path(__file__).with_name("fixtures") / "offline-catalogue.json"

def serve(route):
    url = urlsplit(route.request.url)
    if (url.scheme, url.netloc) != ("https", "horonom.test"):
        route.abort()
        return
    path = (PUBLIC / unquote(url.path).lstrip("/")).resolve()
    if not path.is_relative_to(PUBLIC):
        route.fulfill(status=404, body="")
        return
    if path.is_dir():
        path = path / "index.html"
    if path.is_file():
        mime = "text/javascript" if path.suffix == ".mjs" else mimetypes.guess_type(path)[0]
        route.fulfill(body=path.read_bytes(), content_type=mime or "application/octet-stream")
    elif url.path == "/data/celestial-j2000.json":
        route.fulfill(body=FIXTURE.read_bytes(), content_type="application/json")
    else:
        route.fulfill(status=404, body="")

def exercise(page, query, expected):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(ORIGIN + "/" + query)
    webgl2 = page.evaluate("()=>!!document.createElement('canvas').getContext('webgl2')")
    actual = expected if webgl2 or expected == "legacy-canvas" else "static"
    page.wait_for_function("backend=>document.documentElement.dataset.renderer===backend", arg=actual)
    page.wait_for_function("document.documentElement.dataset.catalogue==='ready'")
    if actual == "static":
        assert page.locator("#fallback").is_visible()
        assert page.locator("#poster").is_visible()
        assert page.locator("#film").is_hidden()
        assert "GPU scene unavailable" in page.locator("#fallback").inner_text()
    else:
        slider = page.locator(".render-debug input")
        slider.evaluate("el=>{el.value='12';el.dispatchEvent(new Event('input',{bubbles:true}))}")
        assert page.locator(".render-debug output").inner_text().startswith(actual)
        page.locator("#play").click()
        page.wait_for_timeout(250)
        before = page.locator("#film").evaluate("canvas=>canvas.toDataURL()")
        page.wait_for_timeout(1000)
        assert before != page.locator("#film").evaluate("canvas=>canvas.toDataURL()")
        page.locator("#play").click()
    page.locator("#open-atlas").click()
    page.wait_for_url("**/atlas/**")
    page.get_by_role("button", name="Eltanin", exact=True).click()
    assert "Gamma Draconis" in page.locator("#product-astronomy").inner_text()
    page.get_by_role("link", name="Mountain sanctuary").click()
    page.wait_for_function("document.documentElement.dataset.catalogue==='ready'")
    assert urlsplit(page.url).path == "/"
    page.locator("#open-about").click()
    page.keyboard.press("Escape")
    assert page.locator("#about").is_hidden()
    assert not errors, errors
    print(page.viewport_size, actual, "WebGL2", webgl2, "offline UI PASS", flush=True)

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.environ.get("CHROMIUM"))
    print("catalogue:", "full" if (PUBLIC / "data/celestial-j2000.json").exists() else "fixture")
    for query, expected in [("?debug=1", "natural-webgl2"), ("?debug=1&renderer=canvas", "legacy-canvas")]:
        for width, height in [(1440, 900), (390, 844)]:
            context = browser.new_context(viewport={"width": width, "height": height},
                                          reduced_motion="reduce", service_workers="block")
            context.route("**/*", serve)
            try:
                exercise(context.new_page(), query, expected)
            finally:
                context.close()
    browser.close()
