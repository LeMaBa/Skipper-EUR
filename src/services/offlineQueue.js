const QUEUE_KEY = 'skipper_offline_queue';
const MAX_ENTRIES = 5;

const offlineQueue = {
  getQueue() {
    try {
      const data = localStorage.getItem(QUEUE_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  },

  saveQueue(queue) {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
  },

  async add(type, data, file = null) {
    const queue = this.getQueue();

    if (queue.length >= MAX_ENTRIES) {
      throw new Error('Offline-Queue ist voll (max. 5 Einträge). Bitte synchronisieren Sie zuerst.');
    }

    const entry = {
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      type,
      data,
      file: null,
      fileName: null,
      fileType: null,
      timestamp: Date.now()
    };

    // Convert file to base64 if provided
    if (file) {
      entry.file = await this.fileToBase64(file);
      entry.fileName = file.name;
      entry.fileType = file.type;
    }

    queue.push(entry);
    this.saveQueue(queue);
    this.dispatchUpdate();
    return entry.id;
  },

  remove(id) {
    const queue = this.getQueue().filter(e => e.id !== id);
    this.saveQueue(queue);
    this.dispatchUpdate();
  },

  clear() {
    localStorage.removeItem(QUEUE_KEY);
    this.dispatchUpdate();
  },

  getCount() {
    return this.getQueue().length;
  },

  fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  },

  base64ToFile(base64, fileName, fileType) {
    const arr = base64.split(',');
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
      u8arr[n] = bstr.charCodeAt(n);
    }
    return new File([u8arr], fileName, { type: fileType });
  },

  async processQueue(handlers) {
    const queue = this.getQueue();
    if (queue.length === 0) return { processed: 0, failed: 0 };

    let processed = 0;
    let failed = 0;

    for (const entry of queue) {
      try {
        const handler = handlers[entry.type];
        if (!handler) {
          failed++;
          continue;
        }

        let file = null;
        if (entry.file) {
          file = this.base64ToFile(entry.file, entry.fileName, entry.fileType);
        }

        await handler(entry.data, file);
        this.remove(entry.id);
        processed++;
      } catch {
        failed++;
      }
    }

    return { processed, failed };
  },

  dispatchUpdate() {
    window.dispatchEvent(new CustomEvent('offlineQueueUpdate', {
      detail: { count: this.getCount() }
    }));
  },

  startAutoSync(handlers) {
    const handleOnline = async () => {
      if (this.getCount() > 0) {
        await this.processQueue(handlers);
      }
    };

    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }
};

export default offlineQueue;
