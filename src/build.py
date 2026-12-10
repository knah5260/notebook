# 用韭菜紀錄（../ref-stock/index.html）的樣式、主題、玻璃程式組出 index.html
import sys
REF = sys.argv[1] if len(sys.argv) > 1 else '../ref-stock/index.html'
L = open(REF).read().split('\n')
g = lambda a, b: '\n'.join(L[a-1:b])
V = open('src/app.js').read().split("APP_VERSION = '")[1].split("'")[0]
head = open('src/head.html').read()
style = g(17, 588).replace('</style>', open('src/extra.css').read() + '</style>')
cfg = open('src/cfg.html').read().replace('{V}', V)
out = head + '\n' + style + '\n' + g(589, 650).replace("'zqThemeMode'", "'nbThemeMode'").replace("'zqThemeRotate'", "'nbThemeRotate'").replace("'zqThemeLast'", "'nbThemeLast'").replace("'zqTheme'", "'nbTheme'").replace("var DEFAULT = 'gallery';", "var DEFAULT = 'dusk';") + '\n</head>\n' + open('src/body.html').read() + '\n' + cfg + '\n' + open('src/app.js').read() + \
      '\n' + g(1539, 1667) + '\n' + g(1668, 1744) + '\n' + g(2153, 2231) + '\n</script>\n</body>\n</html>\n'
open('index.html', 'w').write(out)
print('built', V)
