// 1. Carregamento sob demanda (Lazy Load) + Tela de Loading
AFRAME.registerComponent('lazy-load-model', {
  schema: {
    src: { type: 'string' }
  },

  init: function () {
    this.isLoaded = false;
    this.isLoading = false;
    this.overlay = document.getElementById('loading-overlay');

    const showLoading = (show) => {
      if (this.overlay) {
        this.overlay.style.display = show ? 'flex' : 'none';
      }
    };

    // Inicia o download apenas quando a câmera encontra o marcador
    this.el.parentEl.addEventListener('targetFound', () => {
      if (!this.isLoaded && !this.isLoading) {
        this.isLoading = true;
        showLoading(true);
        this.el.setAttribute('gltf-model', `url(${this.data.src})`);
      } else if (this.isLoading) {
        showLoading(true);
      }
    });

    // Oculta o aviso se o usuário tirar a câmera antes de terminar o download
    this.el.parentEl.addEventListener('targetLost', () => {
      if (this.isLoading) {
        showLoading(false);
      }
    });

    // Oculta o aviso quando o modelo termina de carregar
    this.el.addEventListener('model-loaded', () => {
      this.isLoaded = true;
      this.isLoading = false;
      showLoading(false);
    });

    // Trata erro de carregamento (ex: nome de arquivo incorreto)
    this.el.addEventListener('model-error', (err) => {
      console.error('Erro ao carregar modelo:', this.data.src, err);
      this.isLoading = false;
      showLoading(false);
    });
  }
});

// 2. Gestos no celular: Rotação (1 dedo) + Zoom Pinça (2 dedos)
AFRAME.registerComponent('ar-gesture-handler', {
  schema: {
    rotationSpeed: { type: 'number', default: 0.01 },
    minFactor: { type: 'number', default: 0.2 }, // Reduz até 20% do tamanho inicial
    maxFactor: { type: 'number', default: 5.0 }  // Amplia até 5x o tamanho inicial
  },

  init: function () {
    this.isVisible = false;
    this.isDragging = false;
    this.isPinching = false;
    this.startX = 0;
    this.startY = 0;
    this.initialPinchDistance = 0;
    this.initialScale = 1;
    this.baseScale = this.el.object3D.scale.x || 1;

    this.el.parentEl.addEventListener('targetFound', () => {
      this.isVisible = true;
    });
    this.el.parentEl.addEventListener('targetLost', () => {
      this.isVisible = false;
      this.isDragging = false;
      this.isPinching = false;
    });

    window.addEventListener('touchstart', (e) => {
      if (!this.isVisible) return;

      if (e.touches.length === 1) {
        this.isDragging = true;
        this.isPinching = false;
        this.startX = e.touches[0].clientX;
        this.startY = e.touches[0].clientY;
      } else if (e.touches.length === 2) {
        this.isDragging = false;
        this.isPinching = true;
        this.initialPinchDistance = this.getPinchDistance(e.touches);
        this.initialScale = this.el.object3D.scale.x;
      }
    });

    window.addEventListener('touchmove', (e) => {
      if (!this.isVisible) return;

      // 1 dedo: girar objeto
      if (this.isDragging && e.touches.length === 1) {
        const dx = e.touches[0].clientX - this.startX;
        const dy = e.touches[0].clientY - this.startY;
        this.startX = e.touches[0].clientX;
        this.startY = e.touches[0].clientY;

        this.el.object3D.rotation.y += dx * this.data.rotationSpeed;
        this.el.object3D.rotation.x += dy * this.data.rotationSpeed;
      }

      // 2 dedos: ampliar/reduzir (pinça)
      if (this.isPinching && e.touches.length === 2) {
        const currentDistance = this.getPinchDistance(e.touches);
        const scaleRatio = currentDistance / this.initialPinchDistance;
        let newScale = this.initialScale * scaleRatio;

        const minScale = this.baseScale * this.data.minFactor;
        const maxScale = this.baseScale * this.data.maxFactor;
        newScale = Math.min(Math.max(newScale, minScale), maxScale);

        this.el.object3D.scale.set(newScale, newScale, newScale);
      }
    });

    window.addEventListener('touchend', (e) => {
      if (e.touches.length < 2) this.isPinching = false;
      if (e.touches.length === 0) this.isDragging = false;
    });
  },

  getPinchDistance: function (touches) {
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.hypot(dx, dy);
  }
});