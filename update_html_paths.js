const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const HTML_FILE = path.join(__dirname, 'sukanda-product-detail.html');
const BASE_URL = 'https://www.sukandaonelink.com';

function resolveUrl(urlStr) {
    try {
        if (urlStr.includes('/_next/image?url=')) {
            const urlObj = new URL(urlStr, BASE_URL);
            const actualUrl = urlObj.searchParams.get('url');
            if (actualUrl) {
                return resolveUrl(decodeURIComponent(actualUrl));
            }
        }
        const absoluteUrl = new URL(urlStr, BASE_URL);
        return absoluteUrl.toString();
    } catch (e) {
        return null;
    }
}

function getLocalPath(urlStr) {
    try {
        const resolved = resolveUrl(urlStr);
        if (!resolved) return urlStr;

        if (!/\.(png|jpg|jpeg|gif|svg|webp|ico)(\?.*)?$/i.test(resolved)) {
            return urlStr;
        }

        const urlObj = new URL(resolved);
        return urlObj.pathname; // This matches the structure in public/
    } catch (e) {
        return urlStr;
    }
}

function updateHtml() {
    let html = fs.readFileSync(HTML_FILE, 'utf8');

    // Patterns to match: src, href, srcset, imagesrcset
    const patterns = [
        /(src=["'])([^"']+\.(?:png|jpg|jpeg|gif|svg|webp|ico)(?:\?[^"']*)?)(["'])/g,
        /(href=["'])([^"']+\.(?:png|jpg|jpeg|gif|svg|webp|ico)(?:\?[^"']*)?)(["'])/g,
        /(srcset=["'])([^"']+)(["'])/g,
        /(imagesrcset=["'])([^"']+)(["'])/g,
        /(content=["'])(https?:\/\/[^"']+\.(?:png|jpg|jpeg|gif|svg|webp|ico)(?:\?[^"']*)?)(["'])/g
    ];

    patterns.forEach((pattern, index) => {
        html = html.replace(pattern, (match, p1, p2, p3) => {
            if (index === 2 || index === 3) { // srcset or imagesrcset
                const newParts = p2.split(',').map(part => {
                    const trimmed = part.trim();
                    const pieces = trimmed.split(/\s+/);
                    if (pieces[0]) {
                        pieces[0] = getLocalPath(pieces[0]);
                    }
                    return pieces.join(' ');
                });
                return p1 + newParts.join(', ') + p3;
            } else {
                return p1 + getLocalPath(p2) + p3;
            }
        });
    });

    fs.writeFileSync(HTML_FILE, html);
    console.log('HTML updated with local image paths.');
}

updateHtml();
