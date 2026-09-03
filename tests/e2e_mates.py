import sys

from playwright.sync_api import sync_playwright


BASE_URL = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4173/mates/"


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(
        headless=True,
        executable_path="/usr/bin/google-chrome",
        args=["--no-sandbox"],
    )
    page = browser.new_page(
        viewport={"width": 1440, "height": 1000}, device_scale_factor=1
    )
    console_errors = []
    page.on(
        "console",
        lambda message: (
            console_errors.append(message.text) if message.type == "error" else None
        ),
    )
    page.goto(BASE_URL)
    page.wait_for_load_state("networkidle")

    site_nav = page.get_by_role("navigation", name="Site")
    assert site_nav.get_by_role("link").count() == 1
    assert site_nav.get_by_role("link", name="Prasanna Kotyal", exact=True).is_visible()
    assert page.get_by_text("Back home", exact=True).count() == 0
    assert site_nav.get_by_text("Mates", exact=True).count() == 0
    assert (
        page.locator('meta[name="theme-color"]').get_attribute("content") == "#ffffff"
    )
    assert (
        "personal archive"
        in page.locator('meta[property="og:description"]')
        .get_attribute("content")
        .lower()
    )
    assert page.get_by_role("heading", name="My checkmates").is_visible()
    assert page.get_by_text(
        "last five moves by each side before checkmate", exact=False
    ).is_visible()
    assert page.get_by_text("Selected finishes first").count() == 0
    assert page.get_by_role("button", name="Load more", exact=True).is_visible()
    assert page.get_by_text("games checked").count() == 0
    assert page.get_by_text("All killers", exact=False).count() == 0
    archive = page.get_by_role("list", name="Checkmate archive")
    assert archive.get_by_role("listitem").count() == 12
    cards = archive.get_by_role("listitem")
    assert cards.nth(0).get_by_text("Played as White").is_visible()
    assert cards.nth(1).get_by_text("Played as Black").is_visible()
    assert "Queen sacrifice" not in archive.inner_text()
    columns = archive.evaluate(
        "element => getComputedStyle(element).gridTemplateColumns.split(' ').length"
    )
    assert columns == 3, f"expected three desktop columns, found {columns}"
    first_board_top = archive.locator(".board-viewport").first.bounding_box()["y"]
    assert first_board_top < 700, (
        f"archive starts too low on the page: {first_board_top}px"
    )
    assert archive.locator("[data-piece]").count() > 0

    first_move = archive.locator(".match-foot .move-notation").first
    first_text = first_move.text_content()
    page.wait_for_timeout(1100)
    assert first_move.text_content() != first_text, "board sequence did not advance"

    archive.locator(".sequence-control").first.get_by_role(
        "button", name="Pause sequence against archangeliX"
    ).click()
    paused_text = first_move.text_content()
    page.wait_for_timeout(900)
    assert first_move.text_content() == paused_text
    assert (
        archive.locator(".sequence-control")
        .first.get_by_role("button", name="Play sequence against archangeliX")
        .is_visible()
    )
    page.screenshot(path="/tmp/mates-desktop.png", full_page=True)

    page.get_by_role("button", name="@yamaguru", exact=True).click()
    assert archive.get_by_text("pksike", exact=True).count() == 0
    assert archive.get_by_text("yamaguru", exact=True).count() == 12
    page.get_by_role("button", name="all patterns").click()
    page.get_by_role("option", name="smothered mate").click()
    assert archive.get_by_role("listitem").count() == 1

    page.set_viewport_size({"width": 390, "height": 844})
    page.get_by_role("button", name="All", exact=True).click()
    page.get_by_role("button", name="smothered mate").click()
    page.get_by_role("option", name="all patterns").click()
    page.evaluate("window.scrollTo(0, 0)")
    viewport_width, document_width = page.evaluate(
        "[window.innerWidth, document.documentElement.scrollWidth]"
    )
    overflowing = page.evaluate(
        """Array.from(document.querySelectorAll('*'))
          .map(element => ({
            tag: element.tagName,
            className: element.className,
            left: Math.round(element.getBoundingClientRect().left),
            right: Math.round(element.getBoundingClientRect().right)
          }))
          .filter(element => element.right > window.innerWidth + 1 || element.left < -1)
          .slice(0, 8)"""
    )
    assert document_width == viewport_width, (
        f"mobile page overflows horizontally: {document_width}px; {overflowing}"
    )
    columns = archive.evaluate(
        "element => getComputedStyle(element).gridTemplateColumns.split(' ').length"
    )
    assert columns == 1, f"expected one mobile column, found {columns}"
    page.screenshot(path="/tmp/mates-mobile.png", full_page=False)

    assert not console_errors, f"browser console errors: {console_errors}"
    browser.close()
    print("desktop and mobile layouts, loop playback, filters, and console passed")
