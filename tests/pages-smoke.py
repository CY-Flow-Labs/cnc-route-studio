"""Exercise the published UI against a local copy of the Pages subdirectory."""
from pathlib import Path
from tempfile import TemporaryDirectory
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread

from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys
from selenium.webdriver.support.ui import WebDriverWait

with TemporaryDirectory() as root:
    site = Path(root, "cnc-route-studio")
    site.symlink_to(Path("dist").resolve(), target_is_directory=True)
    handler = partial(SimpleHTTPRequestHandler, directory=root)
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    Thread(target=server.serve_forever, daemon=True).start()
    options = webdriver.ChromeOptions()
    for flag in ["--headless=new", "--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]:
        options.add_argument(flag)
    try:
        with webdriver.Chrome(options=options) as browser:
            browser.set_window_size(390, 844)
            browser.get(f"http://127.0.0.1:{server.server_port}/cnc-route-studio/?demo=fixture")
            wait = WebDriverWait(browser, 30)
            def status():
                return browser.find_element(By.CSS_SELECTOR, '[role="status"]').text

            wait.until(lambda _: '第 5 行' in status())
            assert browser.execute_script('return document.documentElement.scrollWidth <= innerWidth')
            slider = browser.find_element(By.ID, 'demo-height')
            slider.send_keys(*([Keys.ARROW_RIGHT] * 10))
            wait.until(lambda _: '已避開' in status())
            assert slider.get_attribute('value') == '15'
            browser.execute_script("localStorage.setItem('cnc-machine', JSON.stringify({rapidRate:1234}))")
            browser.set_window_size(1280, 900)
            browser.find_element(By.CSS_SELECTOR, 'a.demo-open').click()
            editor = wait.until(lambda driver: driver.find_element(By.CSS_SELECTOR, 'textarea.code-editor'))
            assert 'G0 Z15' in editor.get_attribute('value')
            wait.until(lambda driver: driver.find_element(By.CSS_SELECTOR, '.issues .empty').is_displayed())
            assert browser.execute_script("return JSON.parse(localStorage.getItem('cnc-machine')).rapidRate") == 1234
    finally:
        server.shutdown()
        server.server_close()
