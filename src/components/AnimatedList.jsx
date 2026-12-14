import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useInView } from 'motion/react';
import './AnimatedList.css';

export const AnimatedItem = ({
  children,
  delay = 0,
  index,
  rootRef,
  onMouseEnter,
  onClick,
  className = '',
}) => {
  const ref = useRef(null);
  const inView = useInView(ref, { root: rootRef, amount: 0.15, once: false });

  return (
    <motion.div
      ref={ref}
      data-index={index}
      onMouseEnter={onMouseEnter}
      onClick={onClick}
      initial={index < 10 ? { scale: 1, opacity: 1 } : { scale: 0.98, opacity: 0.7 }}
      animate={inView ? { scale: 1, opacity: 1 } : { scale: 0.98, opacity: 0.85 }}
      transition={{ duration: 0.2, delay }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

const AnimatedList = ({
  items = [],
  renderItem,
  getItemKey,
  onItemSelect,
  showGradients = true,
  enableArrowNavigation = true,
  className = '',
  scrollContainerClassName = '',
  itemClassName = '',
  displayScrollbar = true,
  initialSelectedIndex = -1,
}) => {
  const listRef = useRef(null);
  const [selectedIndex, setSelectedIndex] = useState(initialSelectedIndex);
  const [keyboardNav, setKeyboardNav] = useState(false);
  const [topGradientOpacity, setTopGradientOpacity] = useState(0);
  const [bottomGradientOpacity, setBottomGradientOpacity] = useState(1);

  const updateGradients = useCallback((el) => {
    if (!el) return;
    const { scrollTop, scrollHeight, clientHeight } = el;
    setTopGradientOpacity(scrollTop <= 2 || scrollHeight <= clientHeight ? 0 : Math.min(scrollTop / 50, 1));
    const bottomDistance = scrollHeight - (scrollTop + clientHeight);
    setBottomGradientOpacity(
      scrollHeight <= clientHeight ? 0 : Math.min(bottomDistance / 50, 1)
    );
  }, []);

  const handleItemMouseEnter = useCallback((index) => {
    setSelectedIndex(index);
  }, []);

  const handleItemClick = useCallback(
    (item, index, event) => {
      setSelectedIndex(index);
      if (onItemSelect) {
        onItemSelect(item, index, event);
      }
    },
    [onItemSelect]
  );

  const handleScroll = useCallback(
    (e) => {
      updateGradients(e.target);
    },
    [updateGradients]
  );

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = 0;
    }
    updateGradients(listRef.current);
  }, [items, updateGradients]);

  useEffect(() => {
    if (!enableArrowNavigation) return undefined;
    const handleKeyDown = (e) => {
      if (e.defaultPrevented) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'ArrowDown' || (e.key === 'Tab' && !e.shiftKey)) {
        if (!items.length) return;
        e.preventDefault();
        setKeyboardNav(true);
        setSelectedIndex((prev) => Math.min(prev + 1, items.length - 1));
      } else if (e.key === 'ArrowUp' || (e.key === 'Tab' && e.shiftKey)) {
        if (!items.length) return;
        e.preventDefault();
        setKeyboardNav(true);
        setSelectedIndex((prev) => Math.max(prev - 1, 0));
      } else if (e.key === 'Enter') {
        if (selectedIndex >= 0 && selectedIndex < items.length) {
          e.preventDefault();
          if (onItemSelect) {
            onItemSelect(items[selectedIndex], selectedIndex);
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [items, selectedIndex, onItemSelect, enableArrowNavigation]);

  useEffect(() => {
    if (!keyboardNav || selectedIndex < 0 || !listRef.current) return;
    const container = listRef.current;
    const selectedItem = container.querySelector(`[data-index="${selectedIndex}"]`);
    if (selectedItem) {
      const extraMargin = 50;
      const containerScrollTop = container.scrollTop;
      const containerHeight = container.clientHeight;
      const itemTop = selectedItem.offsetTop;
      const itemBottom = itemTop + selectedItem.offsetHeight;
      if (itemTop < containerScrollTop + extraMargin) {
        container.scrollTo({ top: itemTop - extraMargin, behavior: 'smooth' });
      } else if (itemBottom > containerScrollTop + containerHeight - extraMargin) {
        container.scrollTo({
          top: itemBottom - containerHeight + extraMargin,
          behavior: 'smooth',
        });
      }
    }
    setKeyboardNav(false);
  }, [selectedIndex, keyboardNav]);

  return (
    <div className={`eh-animated-list-container ${className}`}>
      <div
        ref={listRef}
        className={`eh-animated-list ${!displayScrollbar ? 'no-scrollbar' : ''} ${scrollContainerClassName}`}
        onScroll={handleScroll}
      >
        {items.map((item, index) => {
          const key = getItemKey ? getItemKey(item, index) : item?.id ?? index;
          const isSelected = selectedIndex === index;
          return (
            <AnimatedItem
              key={key}
              delay={Math.min(index * 0.025, 0.15)}
              index={index}
              rootRef={listRef}
              onMouseEnter={() => handleItemMouseEnter(index)}
              onClick={(e) => handleItemClick(item, index, e)}
              className={itemClassName}
            >
              {renderItem ? (
                renderItem(item, index, isSelected)
              ) : (
                <div className={`eh-animated-list-default-item ${isSelected ? 'selected' : ''}`}>
                  <p>{String(item)}</p>
                </div>
              )}
            </AnimatedItem>
          );
        })}
      </div>
      {showGradients && (
        <>
          <div
            className="eh-animated-list-top-gradient"
            style={{ opacity: topGradientOpacity }}
            aria-hidden="true"
          />
          <div
            className="eh-animated-list-bottom-gradient"
            style={{ opacity: bottomGradientOpacity }}
            aria-hidden="true"
          />
        </>
      )}
    </div>
  );
};

export default AnimatedList;
