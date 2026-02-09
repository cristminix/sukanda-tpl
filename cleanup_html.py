import re
import os

file_path = 'sukanda-products.html'

with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Replace remote URLs with local paths
# S3 direct links
content = content.replace('https://diamond-production-file-uploads.s3.ap-southeast-1.amazonaws.com/product-images/', 'public/product-images/')
content = content.replace('https://diamond-production-file-uploads.s3.ap-southeast-1.amazonaws.com/images/sol-homepage/', 'public/images/sol-homepage/')

# Next.js image proxy links (decoded)
# Example: https://www.sukandaonelink.com/_next/image?url=https%3A%2F%2Fdiamond-production-file-uploads.s3.ap-southeast-1.amazonaws.com%2Fproduct-images%2F10000884_1.jpg&w=640&q=75
# Note: %2F is /
content = re.sub(
    r'https://www\.sukandaonelink\.com/_next/image\?url=https%3A%2F%2Fdiamond-production-file-uploads\.s3\.ap-southeast-1\.amazonaws\.com%2Fproduct-images%2F([^&"]+)&amp;w=\d+&amp;q=\d+',
    r'public/product-images/\1',
    content
)
content = re.sub(
    r'https://www\.sukandaonelink\.com/_next/image\?url=https%3A%2F%2Fdiamond-production-file-uploads\.s3\.ap-southeast-1\.amazonaws\.com%2Fimages%2Fsol-homepage%2F([^&"]+)&amp;w=\d+&amp;q=\d+',
    r'public/images/sol-homepage/\1',
    content
)

# Other instances of the same proxy
content = re.sub(
    r'src="https://www\.sukandaonelink\.com/_next/image\?url=[^"]+&amp;w=\d+&amp;q=\d+"',
    lambda m: m.group(0).replace('%2F', '/').replace('https://www.sukandaonelink.com/_next/image?url=https://diamond-production-file-uploads.s3.ap-southeast-1.amazonaws.com/product-images/', 'public/product-images/').split('&amp;')[0] + '"',
    content
)

# 2. Clean up img tags
def clean_img_tag(match):
    tag = match.group(0)
    # Remove unwanted attributes
    tag = re.sub(r'\s+srcset="[^"]*"', '', tag, flags=re.DOTALL)
    tag = re.sub(r'\s+data-nimg="[^"]*"', '', tag, flags=re.DOTALL)
    tag = re.sub(r'\s+decoding="[^"]*"', '', tag, flags=re.DOTALL)
    tag = re.sub(r'\s+loading="[^"]*"', '', tag, flags=re.DOTALL)
    tag = re.sub(r'\s+style="\s*color:\s*transparent;\s*"', '', tag, flags=re.DOTALL)

    # Ensure src is clean (sometimes it might still have leftovers)
    tag = re.sub(r'src="https://www\.sukandaonelink\.com/_next/image\?url=https%3A%2F%2Fdiamond-production-file-uploads\.s3\.ap-southeast-1\.amazonaws\.com%2Fproduct-images%2F([^&"]+)(?:&amp;w=\d+&amp;q=\d+)?"', r'src="public/product-images/\1"', tag)
    tag = re.sub(r'src="https://www\.sukandaonelink\.com/_next/image\?url=https%3A%2F%2Fdiamond-production-file-uploads\.s3\.ap-southeast-1\.amazonaws\.com%2Fimages%2Fsol-homepage%2F([^&"]+)(?:&amp;w=\d+&amp;q=\d+)?"', r'src="public/images/sol-homepage/\1"', tag)

    return tag

content = re.sub(r'<img[^>]*>', clean_img_tag, content, flags=re.DOTALL)

# 3. Fix favicons and other assets if missed
content = content.replace('href="/favicon.ico"', 'href="public/favicon.ico"')
content = content.replace('href="/favicon.svg"', 'href="public/favicon.svg"')
content = content.replace('href="/manifest.json"', 'href="public/manifest.json"')

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)

print("Cleanup complete.")
