import { Draggable } from '../utils/draggable.js';
import eventBus from '../utils/eventBus.ts';
import { getHierarchicalPopulationStructureFromData } from '../utils/populationUtils.js';
import {globals} from "../main.js"

class PopulationOnlyWidget {

    populationWidgetContainer: HTMLElement
    draggable: any
    listGroup: HTMLElement
    selectedSuperpopulation: any
    selectedPopulation: any
    allSuperpopulationItems: Map<string, HTMLElement>
    allPopulationItems: Map<string, HTMLElement>
    jsonData: any
    hierarchicalData: any[]
    private hideTimeoutId: ReturnType<typeof setTimeout> | null

    constructor(populationWidgetContainer: HTMLElement, jsonData: any = null) {
        this.populationWidgetContainer = populationWidgetContainer;
        this.draggable = new Draggable(this.populationWidgetContainer);

        this.listGroup = this.populationWidgetContainer.querySelector('.list-group')!;

        this.selectedSuperpopulation = null;
        this.selectedPopulation = null;
        this.allSuperpopulationItems = new Map();
        this.allPopulationItems = new Map();
        this.hideTimeoutId = null;

        this.jsonData = jsonData;
        this.hierarchicalData = jsonData ? getHierarchicalPopulationStructureFromData(jsonData) : [];

        this.configure();
    }

    configure(): void {
        this.populateList();
    }

    populateList(): void {
        // Clean up existing items
        for (const item of this.listGroup.querySelectorAll('.list-group-item')) {
            this.cleanupListItem(item as HTMLElement);
        }

        this.listGroup.innerHTML = '';
        this.allSuperpopulationItems.clear();
        this.allPopulationItems.clear();

        for (const superpopulation of this.hierarchicalData) {
            // Skip creating superpopulation items - only show populations
            // But keep the superpopulation reference for the dividing lines

            // Always add populations for each superpopulation
            for (const population of superpopulation.populations) {
                const populationItem = this.createPopulationItem(population, superpopulation);
                this.listGroup.appendChild(populationItem);
                this.allPopulationItems.set(population.name, populationItem);
            }
        }
    }

    createSuperpopulationItem(superpopulation: any): HTMLElement {
        const container = document.createElement('div');
        container.className = 'superpopulation-widget__superpopulation-container';

        // Superpopulation button with expand/collapse functionality
        const superpopulationButton = document.createElement('button');
        container.appendChild(superpopulationButton);

        superpopulationButton.className = 'superpopulation-widget__superpopulation-button';
        superpopulationButton.textContent = superpopulation.name;
        superpopulationButton.dataset.superpopulation = superpopulation.name;
        superpopulationButton.dataset.acronym = superpopulation.acronym;

        const onSuperpopulationButtonClick = this.onSuperpopulationButtonClick.bind(this, superpopulation);
        (superpopulationButton as any).onSuperpopulationButtonClick = onSuperpopulationButtonClick;
        superpopulationButton.addEventListener('click', onSuperpopulationButtonClick);

        return container;
    }

    createPopulationItem(population: any, superpopulation: any): HTMLElement {
        const container = document.createElement('div');
        container.className = 'superpopulation-widget__population-container';

        // Population button
        const populationButton = document.createElement('button');
        container.appendChild(populationButton);

        populationButton.className = 'superpopulation-widget__population-button';
        populationButton.textContent = population.name;
        populationButton.dataset.population = population.name;
        populationButton.dataset.acronym = population.acronym;
        populationButton.dataset.superpopulation = superpopulation.acronym;

        const onPopulationButtonClick = this.onPopulationButtonClick.bind(this, population);
        (populationButton as any).onPopulationButtonClick = onPopulationButtonClick;
        populationButton.addEventListener('click', onPopulationButtonClick);

        return container;
    }

    onSuperpopulationButtonClick(superpopulation: any, event: Event): void {
        event.stopPropagation();

        if (this.selectedSuperpopulation && this.selectedSuperpopulation.name === superpopulation.name) {
            // Deselect current superpopulation
            (event.target as HTMLElement).classList.remove('widget-service__button--active');
            const deselectedSuperpopulation = this.selectedSuperpopulation;
            this.selectedSuperpopulation = null;

            // Stay on heatmapScene: the card is still up. HeatmapLook repaints
            // the default color on the deselection.
            eventBus.publish('superpopulation:deselected', { superpopulation: deselectedSuperpopulation, acronym: deselectedSuperpopulation.acronym });
        } else {
            // Clear all previous selections
            this.clearAllSelections();

            // Select new superpopulation
            (event.target as HTMLElement).classList.add('widget-service__button--active');
            this.selectedSuperpopulation = superpopulation;

            console.log(`Selected superpopulation: ${superpopulation.name}`);

            globals.widgetService.activateLook('heatmapScene');
            eventBus.publish('superpopulation:selected', { acronym: superpopulation.acronym });
        }
    }

    onPopulationButtonClick(population: any, event: Event): void {
        event.stopPropagation();

        if (this.selectedPopulation && this.selectedPopulation.name === population.name) {
            // Deselect current population
            (event.target as HTMLElement).classList.remove('widget-service__button--active');
            const deselectedPopulation = this.selectedPopulation;
            this.selectedPopulation = null;

            // Stay on heatmapScene: the card is still up. HeatmapLook repaints
            // the default color on the deselection.
            eventBus.publish('population:deselected', { population: deselectedPopulation, acronym: deselectedPopulation.acronym });
        } else {
            // Clear all previous selections
            this.clearAllSelections();

            // Select new population
            (event.target as HTMLElement).classList.add('widget-service__button--active');
            this.selectedPopulation = population;

            console.log(`Selected population: ${population.name}`);

            globals.widgetService.activateLook('heatmapScene');
            eventBus.publish('population:selected', { acronym: population.acronym });
        }
    }

    cleanupListItem(item: HTMLElement): void {
        // Clean up superpopulation buttons
        const superpopulationButton = item.querySelector('.superpopulation-widget__superpopulation-button') as any;
        if (superpopulationButton && superpopulationButton.onPopulationButtonClick) {
            superpopulationButton.removeEventListener('click', superpopulationButton.onPopulationButtonClick);
            delete superpopulationButton.onPopulationButtonClick;
        }

        // Clean up population buttons
        const populationButton = item.querySelector('.superpopulation-widget__population-button') as any;
        if (populationButton && populationButton.onPopulationButtonClick) {
            populationButton.removeEventListener('click', populationButton.onPopulationButtonClick);
            delete populationButton.onPopulationButtonClick;
        }
    }

    /**
     * A pending hide must not outlive the call that supersedes it: its deferred
     * display:none would land on a card that has since been reopened.
     */
    private cancelPendingHide(): void {
        if (this.hideTimeoutId !== null) {
            clearTimeout(this.hideTimeoutId);
            this.hideTimeoutId = null;
        }
    }

    showCard(): void {
        this.cancelPendingHide();
        this.populationWidgetContainer.style.display = '';
        this.populationWidgetContainer.style.top = '0px';
        this.populationWidgetContainer.style.left = '0px';
        setTimeout(() => {
            this.populationWidgetContainer.classList.add('show');
        }, 0);
    }

    hideCard(): void {
        this.cancelPendingHide();
        this.populationWidgetContainer.classList.remove('show');
        this.hideTimeoutId = setTimeout(() => {
            this.hideTimeoutId = null;
            this.populationWidgetContainer.style.display = 'none';
        }, 200);
    }

    clearAllSelections(): void {
        // Clear all button active states
        const allButtons = this.listGroup.querySelectorAll('.superpopulation-widget__superpopulation-button, .superpopulation-widget__population-button');
        allButtons.forEach(button => {
            button.classList.remove('widget-service__button--active');
        });

        // Clear internal state
        this.selectedSuperpopulation = null;
        this.selectedPopulation = null;
    }

    /**
     * Update the widget with new data
     */
    updateData(dataset: any): void {
        this.hierarchicalData = dataset ? getHierarchicalPopulationStructureFromData(dataset) : [];
        this.clearAllSelections();
        this.populateList();
    }

    /**
     * Clear any selection and leave heatmapScene: reset() is how every path that
     * takes the card down (its own button, another widget's, a dataset load)
     * hands the graph back to nodeEmphasisScene.
     */
    reset(): void {
        // Publish before leaving heatmapScene, so HeatmapLook is still active to
        // repaint its nodes to the default color for the next time the card opens.
        if (this.selectedPopulation) {
            const deselectedPopulation = this.selectedPopulation;
            eventBus.publish('population:deselected', { population: deselectedPopulation, acronym: deselectedPopulation.acronym });
        } else if (this.selectedSuperpopulation) {
            const deselectedSuperpopulation = this.selectedSuperpopulation;
            eventBus.publish('superpopulation:deselected', { superpopulation: deselectedSuperpopulation, acronym: deselectedSuperpopulation.acronym });
        }
        this.clearAllSelections();
        globals.widgetService.activateLook('nodeEmphasisScene');
    }

    destroy(): void {
        this.draggable.destroy();
    }
}

export default PopulationOnlyWidget;
