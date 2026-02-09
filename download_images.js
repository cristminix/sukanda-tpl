const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');
const { URL } = require('url');

const HTML_FILE = path.join(__dirname, 'sukanda-product-detail.html');
const BASE_URL = 'https://www.sukandaonelink.com';
const OUTPUT_DIR = path.join(__dirname, 'public');

if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

function download(url, dest) {
    return new Promise((resolve, reject) => {
        if (fs.existsSync(dest)) {
            console.log(`Skipping (already exists): ${dest}`);
            return resolve();
        }

        const dir = path.dirname(dest);
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }

        const file = fs.createWriteStream(dest);
        const protocol = url.startsWith('https') ? https : http;

        protocol.get(url, (response) => {
            if (response.statusCode !== 200) {
                reject(new Error(`Failed to download ${url}: ${response.statusCode}`));
                return;
            }
            response.pipe(file);
            file.on('finish', () => {
                file.close();
                console.log(`Downloaded: ${url} -> ${dest}`);
                resolve();
            });
        }).on('error', (err) => {
            fs.unlink(dest, () => {});
            reject(err);
        });
    });
}

function extractUrls(html) {
    const urls = new Set();

    // Regex for src, href, srcset, imagesrcset
    const patterns = [
        /src=["']([^"']+)["']/g,
        /href=["']([^"']+\.(?:png|jpg|jpeg|gif|svg|webp|ico))["']/g,
        /srcset=["']([^"']+)["']/g,
        /imagesrcset=["']([^"']+)["']/g
    ];

    patterns.forEach(pattern => {
        let match;
        while ((match = pattern.exec(html)) !== null) {
            const val = match[1];
            // Split srcset/imagesrcset by comma and clean up descriptors
            if (val.includes(',')) {
                val.split(',').forEach(part => {
                    const urlPart = part.trim().split(/\s+/)[0];
                    if (urlPart) urls.add(urlPart);
                });
            } else {
                urls.add(val);
            }
        }
    });

    return Array.from(urls);
}

function resolveUrl(urlStr) {
    try {
        // Handle Next.js image proxy URLs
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
        console.error(`Error resolving URL ${urlStr}: ${e.message}`);
        return null;
    }
}

function getDestinationPath(urlStr) {
    try {
        const urlObj = new URL(urlStr);
        let pathname = decodeURIComponent(urlObj.pathname);

        // Remove leading slash for path join
        if (pathname.startsWith('/')) {
            pathname = pathname.substring(1);
        }

        return path.join(OUTPUT_DIR, pathname);
    } catch (e) {
        return null;
    }
}

async function main() {
    try {
        const html = fs.readFileSync(HTML_FILE, 'utf8');
        const rawUrls = extractUrls(html);
        console.log(`Found ${rawUrls.length} potential image references.`);

        const tasks = [];
        for (const rawUrl of rawUrls) {
            const resolved = resolveUrl(rawUrl);
            if (!resolved) continue;

            const dest = getDestinationPath(resolved);
            if (!dest) continue;

            // Only download images/icons
            if (/\.(png|jpg|jpeg|gif|svg|webp|ico)(\?.*)?$/i.test(resolved)) {
                tasks.push(download(resolved, dest).catch(err => console.error(err.message)));
            }
        }

        await Promise.all(tasks);
        console.log('All downloads completed.');
    } catch (err) {
        console.error(`Critical error: ${err.message}`);
    }
}

main();
