import { createMiniCard } from './components/miniCard.js';
import { createCollectionViewer } from './ui.js';
import { getTypeIcon } from './utils.js';
import { getAllCards } from './db.js';

export function displayFilteredCards(cards, selectedTypes, filterMode) {
  const grid = document.querySelector('.collection-grid');
  if (!grid) return;
  
  grid.innerHTML = '';
  
  let filteredCards;
  
  if (selectedTypes.length === 0 || (selectedTypes.length === 1 && selectedTypes[0] === 'all')) {
    filteredCards = cards;
  } else if (filterMode === 'and') {
    filteredCards = cards.filter(card => 
      selectedTypes.every(type => card.type.includes(type))
    );
  } else { // 'single' or 'or'
    filteredCards = cards.filter(card => 
      selectedTypes.some(type => card.type.includes(type))
    );
  }
  
  if (filteredCards.length === 0) {
    grid.innerHTML = `
      <div class="no-cards-message">
        No Pogemons found matching the selected filters
      </div>
    `;
    return;
  }
  
  filteredCards.forEach(card => {
    const miniCard = createMiniCard(card);
    grid.appendChild(miniCard);
  });
}

export async function showCollection() {
  let viewer = document.querySelector('.collection-viewer');
  
  if (!viewer) {
    // Create the viewer if it doesn't exist
    viewer = await createCollectionViewer();
  }
  
  const grid = viewer.querySelector('.collection-grid');
  const tabsContainer = viewer.querySelector('.collection-tabs');
  
  if (!grid || !tabsContainer) {
    console.error('Required collection elements not found');
    return;
  }

  try {
    const cards = await getAllCards();
    cards.sort((a, b) => b.timestamp - a.timestamp);
    
    // Get unique types from all cards
    const allTypes = new Set();
    cards.forEach(card => {
      card.type.split('/').forEach(type => {
        allTypes.add(type.trim());
      });
    });
    
    // Create type tabs
    tabsContainer.innerHTML = `
      <button class="type-tab" data-type="all">
        <span>ALL</span>
      </button>
      ${Array.from(allTypes).sort().map(type => `
        <button class="type-tab" data-type="${type}">
          <div class="type-icon ${type.toLowerCase()}">${getTypeIcon(type)}</div>
          <span>${type}</span>
        </button>
      `).join('')}
    `;

    let selectedTypes = new Set();
    let filterMode = 'single'; // 'single', 'or', 'and'
    
    // Add tab click handlers
    const tabs = tabsContainer.querySelectorAll('.type-tab');
    tabs.forEach(tab => {
      tab.addEventListener('click', (e) => {
        const type = tab.dataset.type;
        
        if (e.ctrlKey || e.metaKey) {
          // CTRL/CMD click for AND filter (max 2)
          if (filterMode !== 'and') {
            selectedTypes.clear(); // Clear previous selections
            filterMode = 'and';
          }
          
          if (selectedTypes.has(type)) {
            selectedTypes.delete(type);
          } else if (selectedTypes.size < 2) {
            selectedTypes.add(type);
          }
          
        } else if (e.shiftKey) {
          // SHIFT click for OR filter
          filterMode = 'or';
          if (selectedTypes.has(type)) {
            selectedTypes.delete(type);
          } else {
            selectedTypes.add(type);
          }
          
        } else {
          // Normal click for single filter
          filterMode = 'single';
          selectedTypes.clear();
          selectedTypes.add(type);
        }

        // Update visual state of tabs
        tabs.forEach(t => {
          t.classList.remove('selected-single', 'selected-or', 'selected-and');
          if (selectedTypes.has(t.dataset.type)) {
            t.classList.add(`selected-${filterMode}`);
          }
        });
        
        // Apply filters
        if (type === 'all' && filterMode === 'single') {
          selectedTypes.clear();
        }
        
        displayFilteredCards(cards, Array.from(selectedTypes), filterMode);
      });
    });
    
    // Initial display of all cards
    displayFilteredCards(cards, [], 'single');
    
    viewer.classList.remove('hidden');
  } catch (error) {
    console.error('Error loading collection:', error);
  }
}