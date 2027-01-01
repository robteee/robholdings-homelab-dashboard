"""Optional test-only Playwright smoke test; run demo server first."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
base=os.getenv("HOMELAB_TEST_URL","http://127.0.0.1:8765/dashboard/homelab/?demo=1")
out=Path(os.getenv("HOMELAB_SCREENSHOT_DIR","homelab-runtime/local/screenshots"))
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH","/usr/bin/chromium"),args=["--no-sandbox"])
    page=browser.new_page(viewport={"width":1440,"height":1050},device_scale_factor=1)
    errors=[]
    page.on("pageerror",lambda error: errors.append(str(error)))
    page.goto(base)
    page.locator("#metrics").get_by_text("24%",exact=True).wait_for()
    assert "Synthetic preview" in page.locator("#mode").inner_text()
    assert page.locator("#telemetry-content").is_visible()
    page.locator("#telemetry-toggle").click()
    assert not page.locator("#telemetry-content").is_visible()
    page.locator("#telemetry-toggle").click()
    assert page.locator("#telemetry-content").is_visible()
    page.screenshot(path=str(out/"overview.png"),full_page=True)
    for view in ("services","network","traffic","activity","setup"):
        page.locator(f'[data-view="{view}"]').click()
        assert page.locator(f"#view-{view}").is_visible()
        assert page.locator(f'[data-view="{view}"]').get_attribute("aria-current")=="page"
        if view=="services":
            page.locator("#service-filter").select_option("unreachable")
            assert page.locator("tbody tr").count()==1
            page.locator("#service-filter").select_option("all")
            assert page.locator("tbody tr").count()==7
        if view=="setup":
            assert page.get_by_text("CGNAT status",exact=True).is_visible()
            assert page.get_by_text("LAN addressing",exact=True).is_visible()
        if view=="traffic":
            page.locator("#globe svg").wait_for()
            start=page.locator("#globe svg path").nth(1).get_attribute("d")
            page.locator("#globe-right").click()
            assert start!=page.locator("#globe svg path").nth(1).get_attribute("d")
            page.locator("#globe-reset").click()
            page.screenshot(path=str(out/"traffic.png"),full_page=True)
    page.locator("#refresh").click()
    page.locator("#refresh").wait_for()
    assert not errors,errors
    mobile=browser.new_page(viewport={"width":390,"height":844},is_mobile=True,has_touch=True,device_scale_factor=1)
    mobile.goto(base)
    mobile.locator("#metrics").get_by_text("24%",exact=True).wait_for()
    assert mobile.evaluate("document.documentElement.scrollWidth <= innerWidth")
    mobile.screenshot(path=str(out/"mobile.png"),full_page=True)
    mobile.locator('[data-view="network"]').click()
    assert mobile.locator("#view-network").is_visible()
    assert mobile.evaluate("document.documentElement.scrollWidth <= innerWidth")
    browser.close()
print("Browser smoke passed: all 6 views, filters, globe rotation/reset, refresh and mobile width.")
