// Pro QR Code Generator - Main Application
class QRCodeGenerator {
    constructor() {
        this.canvas = document.getElementById('qrCanvas');
        this.urlInput = document.getElementById('urlInput');
        this.colorPicker = document.getElementById('colorPicker');
        this.bgColorPicker = document.getElementById('bgColorPicker');
        this.logoUpload = document.getElementById('logoUpload');
        this.uploadBtn = document.getElementById('uploadBtn');
        this.generateBtn = document.getElementById('generateBtn');
        this.downloadPNG = document.getElementById('downloadPNG');
        this.downloadSVG = document.getElementById('downloadSVG');
        this.downloadActions = document.getElementById('downloadActions');
        this.qrPlaceholder = document.getElementById('qrPlaceholder');
        this.removeLogoBtn = document.getElementById('removeLogoBtn');
        this.logoFileName = document.getElementById('logoFileName');
        this.colorValue = document.querySelector('.color-value');
        this.bgColorValue = document.querySelector('.bg-color-value');
        
        this.currentLogo = null;
        this.currentQRDataURL = null;
        
        this.init();
    }

    init() {
        this.attachEventListeners();
        this.updateColorValue();
        this.updateBgColorValue();
    }

    attachEventListeners() {
        this.generateBtn.addEventListener('click', () => this.generateQRCode());
        this.colorPicker.addEventListener('input', (e) => {
            this.updateColorValue();
        });
        this.bgColorPicker.addEventListener('input', (e) => {
            this.updateBgColorValue();
        });
        this.uploadBtn.addEventListener('click', () => this.logoUpload.click());
        this.logoUpload.addEventListener('change', (e) => this.handleLogoUpload(e));
        this.downloadPNG.addEventListener('click', () => this.downloadAsPNG());
        this.downloadSVG.addEventListener('click', () => this.downloadAsSVG());
        this.removeLogoBtn.addEventListener('click', () => this.removeLogo());
        this.urlInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.generateQRCode();
        });
    }

    updateColorValue() {
        this.colorValue.textContent = this.colorPicker.value;
    }

    updateBgColorValue() {
        this.bgColorValue.textContent = this.bgColorPicker.value;
    }

    handleLogoUpload(event) {
        const file = event.target.files[0];
        if (file) {
            this.processLogo(file);
        }
    }

    processLogo(file) {
        if (!file.type.startsWith('image/')) {
            this.showError('Please upload a valid image file');
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            this.currentLogo = e.target.result;
            this.logoFileName.textContent = file.name;
            this.removeLogoBtn.style.display = 'inline-flex';
            this.showSuccess('Logo uploaded successfully!');
        };
        reader.readAsDataURL(file);
    }

    removeLogo() {
        this.currentLogo = null;
        this.logoUpload.value = '';
        this.logoFileName.textContent = 'No file chosen';
        this.removeLogoBtn.style.display = 'none';
        this.showSuccess('Logo removed');
    }

    async generateQRCode() {
        const url = this.urlInput.value.trim();
        
        if (!url) {
            this.showError('Please enter a URL or text');
            return;
        }

        // Validate URL format (add https:// if missing)
        let finalUrl = url;
        if (!url.startsWith('http://') && !url.startsWith('https://') && (url.includes('.') || url.includes('localhost'))) {
            finalUrl = 'https://' + url;
        }

        this.showLoading();

        try {
            // Generate QR code
            const qrCodeDataURL = await this.generateQRDataURL(finalUrl);
            this.currentQRDataURL = qrCodeDataURL;
            
            // Load and process the QR code
            const img = new Image();
            img.onload = () => {
                // Set canvas size
                const size = 400;
                this.canvas.width = size;
                this.canvas.height = size;
                const ctx = this.canvas.getContext('2d');
                
                // Draw background
                ctx.fillStyle = this.bgColorPicker.value;
                ctx.fillRect(0, 0, size, size);
                
                // Calculate image size to maintain aspect ratio
                const qrSize = Math.min(size, size);
                const x = (size - qrSize) / 2;
                const y = (size - qrSize) / 2;
                
                // Draw QR code
                ctx.drawImage(img, x, y, qrSize, qrSize);
                
                // Change QR code color if needed
                if (this.colorPicker.value !== '#000000') {
                    this.changeQRColor(this.canvas, this.colorPicker.value);
                }
                
                // Add logo if exists
                if (this.currentLogo) {
                    this.addLogoToQR(this.canvas);
                }
                
                // Show canvas and hide placeholder
                this.canvas.style.display = 'block';
                this.qrPlaceholder.style.display = 'none';
                this.downloadActions.style.display = 'flex';
                this.hideLoading();
                this.showSuccess('QR Code generated successfully!');
            };
            
            img.onerror = () => {
                this.hideLoading();
                this.showError('Failed to generate QR code. Please try again.');
            };
            
            img.src = qrCodeDataURL;
            
        } catch (error) {
            console.error('QR Generation Error:', error);
            this.showError('Failed to generate QR code. Please try again.');
            this.hideLoading();
        }
    }

    generateQRDataURL(text) {
        return new Promise((resolve, reject) => {
            try {
                // Create canvas for QR code
                const canvas = document.createElement('canvas');
                QRCode.toCanvas(canvas, text, {
                    width: 400,
                    margin: 2,
                    color: {
                        dark: '#000000',
                        light: '#FFFFFF'
                    },
                    errorCorrectionLevel: 'H'
                }, (error) => {
                    if (error) {
                        reject(error);
                    } else {
                        resolve(canvas.toDataURL());
                    }
                });
            } catch (error) {
                reject(error);
            }
        });
    }

    changeQRColor(canvas, color) {
        const ctx = canvas.getContext('2d');
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;
        
        // Parse color
        const r = parseInt(color.slice(1, 3), 16);
        const g = parseInt(color.slice(3, 5), 16);
        const b = parseInt(color.slice(5, 7), 16);
        
        for (let i = 0; i < data.length; i += 4) {
            // Check if pixel is black or dark (QR code modules)
            if (data[i] < 50 && data[i+1] < 50 && data[i+2] < 50) {
                data[i] = r;
                data[i+1] = g;
                data[i+2] = b;
            }
        }
        
        ctx.putImageData(imageData, 0, 0);
    }

    addLogoToQR(canvas) {
        const ctx = canvas.getContext('2d');
        const logo = new Image();
        const logoSize = canvas.width * 0.2; // Logo takes 20% of QR size
        const x = (canvas.width - logoSize) / 2;
        const y = (canvas.height - logoSize) / 2;
        
        // Add white background for logo
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(x - 5, y - 5, logoSize + 10, logoSize + 10);
        
        // Add border
        ctx.strokeStyle = '#CCCCCC';
        ctx.lineWidth = 2;
        ctx.strokeRect(x - 5, y - 5, logoSize + 10, logoSize + 10);
        
        logo.onload = () => {
            ctx.drawImage(logo, x, y, logoSize, logoSize);
        };
        
        logo.src = this.currentLogo;
    }

    downloadAsPNG() {
        if (!this.canvas.style.display === 'block' || !this.currentQRDataURL) {
            this.showError('No QR code to download');
            return;
        }

        try {
            const link = document.createElement('a');
            link.download = `qrcode_${Date.now()}.png`;
            link.href = this.canvas.toDataURL('image/png');
            link.click();
            this.showSuccess('QR Code downloaded as PNG!');
        } catch (error) {
            this.showError('Failed to download PNG');
        }
    }

    downloadAsSVG() {
        if (!this.canvas.style.display === 'block' || !this.currentQRDataURL) {
            this.showError('No QR code to download');
            return;
        }

        try {
            // Convert canvas to SVG
            const svgData = this.canvasToSVG(this.canvas);
            const blob = new Blob([svgData], { type: 'image/svg+xml' });
            const link = document.createElement('a');
            const url = URL.createObjectURL(blob);
            link.href = url;
            link.download = `qrcode_${Date.now()}.svg`;
            link.click();
            URL.revokeObjectURL(url);
            this.showSuccess('QR Code downloaded as SVG!');
        } catch (error) {
            this.showError('Failed to download SVG');
        }
    }

    canvasToSVG(canvas) {
        const ctx = canvas.getContext('2d');
        const width = canvas.width;
        const height = canvas.height;
        const imageData = ctx.getImageData(0, 0, width, height);
        
        let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`;
        svg += `<rect width="${width}" height="${height}" fill="${this.bgColorPicker.value}"/>`;
        
        // Sample pixels every 4px for performance
        const step = 4;
        for (let y = 0; y < height; y += step) {
            for (let x = 0; x < width; x += step) {
                const idx = (y * width + x) * 4;
                // Check if pixel is not background color
                if (imageData.data[idx] < 128 || 
                    imageData.data[idx+1] < 128 || 
                    imageData.data[idx+2] < 128) {
                    svg += `<rect x="${x}" y="${y}" width="${step}" height="${step}" fill="${this.colorPicker.value}"/>`;
                }
            }
        }
        
        // Add logo if exists
        if (this.currentLogo) {
            const logoSize = width * 0.2;
            const x = (width - logoSize) / 2;
            const y = (height - logoSize) / 2;
            svg += `<rect x="${x-5}" y="${y-5}" width="${logoSize+10}" height="${logoSize+10}" fill="white" stroke="#CCCCCC" stroke-width="2"/>`;
            svg += `<image href="${this.currentLogo}" x="${x}" y="${y}" width="${logoSize}" height="${logoSize}" preserveAspectRatio="xMidYMid meet"/>`;
        }
        
        svg += `</svg>`;
        return svg;
    }

    showLoading() {
        this.generateBtn.classList.add('loading');
        this.generateBtn.disabled = true;
        this.generateBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Generating...';
    }

    hideLoading() {
        this.generateBtn.classList.remove('loading');
        this.generateBtn.disabled = false;
        this.generateBtn.innerHTML = '<i class="fas fa-magic"></i> Generate QR Code';
    }

    showError(message) {
        this.showNotification(message, 'error');
    }

    showSuccess(message) {
        this.showNotification(message, 'success');
    }

    showNotification(message, type) {
        // Remove existing notifications
        const existingNotifications = document.querySelectorAll('.notification');
        existingNotifications.forEach(notif => notif.remove());
        
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.innerHTML = `
            <i class="fas ${type === 'error' ? 'fa-exclamation-circle' : 'fa-check-circle'}"></i>
            <span>${message}</span>
        `;
        
        document.body.appendChild(notification);
        
        // Remove after 3 seconds
        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new QRCodeGenerator();
});