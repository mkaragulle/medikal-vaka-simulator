import { useLayoutEffect, useRef, useState } from 'react';

// Only opaque IDs go into browser history. Case answers and account data stay in memory.
export default function useStudyNavigation(route) {
  const latest = useRef(route);
  const stack = useRef([]);
  const exitUntil = useRef(0);
  const [drawer, setDrawer] = useState(false);
  const home = route.tab === 'home' && !route.selectedBranchId;
  const page = route.sidePage;
  const layer = route.showPlus ? 'membership' : route.searchOpen ? 'search' : route.toolsTab ? 'tools' : drawer ? 'drawer' : '';
  const key = JSON.stringify([route.tab, page?.name, page?.tab, page?.item?.id, route.selectedBranchId, route.selectedCaseId, layer]);
  const exam = route.examState?.active;
  const index = exam ? route.examState.currentIndex : null;

  useLayoutEffect(() => {
    latest.current = route;
    const entries = stack.current;
    if (entries.at(-1)?.route?.user !== route.user) entries.length = 0;
    const last = entries.at(-1);
    if (!route.user) {
      stack.current = [];
      return;
    }
    const entry = { key, layer, route, y: window.scrollY };
    const state = { study: entries.length };
    if (!last) {
      if (history.state?.study !== 0) {
        history.replaceState({ study: -1 }, '');
        history.pushState({ study: 0 }, '');
      }
      if (!home || layer) {
        entries.push(null);
        history.pushState({ study: 1 }, '');
      }
    } else if (last.key === key || (exam && last.route.examState?.active && layer === last.layer)) {
      last.route = route;
      return;
    } else if (last.layer && entries.at(-2)?.key === key) {
      history.back();
      return;
    } else if ((last.layer && layer !== 'membership') || (home && !layer) || last.route.examState?.active) {
      entries.pop();
      history.replaceState({ study: entries.length }, '');
    } else {
      history.pushState(state, '');
    }
    entries.push(entry);
  });

  useLayoutEffect(() => {
    if (!exam) return;
    window.scrollTo({ top: 0, behavior: 'instant' });
    const frame = requestAnimationFrame(() => {
      const header = document.querySelector('.exam-head h1');
      if (header) {
        header.tabIndex = -1;
        header.focus({ preventScroll: true });
      }
      window.scrollTo({ top: 0, behavior: 'instant' });
    });
    return () => cancelAnimationFrame(frame);
  }, [exam, index]);

  useLayoutEffect(() => {
    const node = route.caseDrawerRef.current;
    if (!node) return;
    const update = () => setDrawer(node.open);
    const observer = new MutationObserver(update);
    observer.observe(node, { attributes: true, attributeFilter: ['open'] });
    return () => { observer.disconnect(); setDrawer(false); };
  }, [route.selectedBranchId, route.tab, route.caseDrawerRef]);

  useLayoutEffect(() => {
    const old = history.scrollRestoration;
    history.scrollRestoration = 'manual';
    const track = () => { const last = stack.current.at(-1); if (last) last.y = window.scrollY; };
    const pop = (event) => {
      const entries = stack.current;
      const current = latest.current;
      if (!current.user) return;
      if (event.state?.study === -1) {
        if (entries.length === 1 && Date.now() < exitUntil.current) return;
        history.pushState({ study: 0 }, '');
        entries.length = 0;
        current.onHome();
        exitUntil.current = Date.now() + 2100;
        current.onExitHint();
        return;
      }
      if (entries.length < 2) return;
      const previous = entries.at(-2);
      if (current.examState?.active && !entries.at(-1)?.layer) {
        history.pushState({ study: entries.length - 1 }, '');
        if (current.leaveExam) current.onCancelLeave();
        else current.onLeaveExam();
        return;
      }
      if (event.state?.study >= entries.length) return;
      entries.pop();
      if (current.caseDrawerRef.current?.open) current.caseDrawerRef.current.close();
      if (!previous) {
        entries.length = 0;
        current.onHome();
        return;
      }
      current.restore(previous.route);
      const y = previous.y;
      requestAnimationFrame(() => window.scrollTo({ top: y, behavior: 'instant' }));
    };
    window.addEventListener('popstate', pop);
    window.addEventListener('scroll', track, { passive: true });
    return () => {
      window.removeEventListener('popstate', pop);
      window.removeEventListener('scroll', track);
      history.scrollRestoration = old;
    };
  }, []);
}
