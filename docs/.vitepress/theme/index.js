// Default VitePress theme in the colors of Gryffi, with the screenshots of
// the user guide next to the text (shots.js) and its videos (videos.js)
import DefaultTheme from 'vitepress/theme';
import { useRoute } from 'vitepress';
import { nextTick, onMounted, watch } from 'vue';
import { initShots } from './shots.js';
import { initVideos } from './videos.js';
import './custom.css';

export default {
  extends: DefaultTheme,
  setup() {
    const route = useRoute();
    const init = () => {
      initShots();
      initVideos();
    };
    onMounted(init);
    watch(() => route.path, () => nextTick(init));
  }
};
