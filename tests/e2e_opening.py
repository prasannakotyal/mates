import sys

from playwright.sync_api import sync_playwright


url = sys.argv[1]

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(
        headless=True,
        executable_path="/usr/bin/google-chrome",
        args=["--no-sandbox"],
    )
    page = browser.new_page()
    page.set_default_timeout(3_000)
    console_errors = []
    page.on(
        "console",
        lambda message: console_errors.append(message.text)
        if message.type == "error"
        else None,
    )
    page.goto(url)

    heading = page.get_by_role("heading", name="My checkmates")
    assert heading.is_visible(), f"mate archive did not render; console={console_errors}"
    browser.close()
    print(f"mate archive rendered at {url}")
