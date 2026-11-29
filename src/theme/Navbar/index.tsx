import {useEffect, useRef, type ComponentProps} from 'react';
import Navbar from '@theme-original/Navbar';
import {useNavbarMobileSidebar} from '@docusaurus/theme-common/internal';
import {useSwipeable} from 'react-swipeable';

/** A swipe that opens the sidebar must start this close to the left edge (other swipes stay with the page). */
const EDGE = 32;
/** How far the finger must travel. */
const DISTANCE = 40;

/** On phones, swiping right from the left edge opens the menu sidebar and swiping left closes it, like a native app. */
function useSidebarSwipe() {
  const sidebar = useNavbarMobileSidebar();
  // One toggle per swipe: the next events of the same swipe may still see the state from before it.
  const acted = useRef(false);
  const {ref} = useSwipeable({
    onSwipeStart: () => {
      acted.current = false;
    },
    onSwiping: ({dir, absX, absY, initial}) => {
      if (acted.current || !sidebar.shouldRender || absX < DISTANCE || absX < 2 * absY) return;
      const opens = dir === 'Right' && !sidebar.shown && initial[0] <= EDGE;
      const closes = dir === 'Left' && sidebar.shown;
      if (!opens && !closes) return;
      acted.current = true;
      sidebar.toggle();
    },
  });
  // Listen on the whole document, not just the navbar.
  useEffect(() => {
    ref(document as unknown as HTMLElement);
    return () => ref(null);
  }, [ref]);
}

export default function NavbarWrapper(props: ComponentProps<typeof Navbar>) {
  useSidebarSwipe();
  return <Navbar {...props} />;
}
