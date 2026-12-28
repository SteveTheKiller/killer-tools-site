import { useRoute } from 'vue-router';

// The page scrolls inside the site's frame, where the browser doesn't follow an address like /setup#linux by itself.
export function useHashScroll() {
  const route = useRoute();
  function goToHash() {
    const id = route.hash.slice(1);
    if (id) {
      document.getElementById(id)?.scrollIntoView({ block: 'start' });
    }
  }
  watch(() => route.hash, goToHash, { flush: 'post' });
  onMounted(goToHash);
}
