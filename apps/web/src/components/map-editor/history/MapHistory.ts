import type { MapElement } from '../../../lib/types';

export interface Command {
  name: string;
  execute(): void;
  undo(): void;
}

export class MapHistory {
  private undoStack: Command[] = [];
  private redoStack: Command[] = [];
  private maxHistory: number;
  private onChangeListeners: Array<() => void> = [];

  constructor(maxHistory = 100) {
    this.maxHistory = maxHistory;
  }

  public push(command: Command) {
    this.redoStack = [];
    this.undoStack.push(command);
    if (this.undoStack.length > this.maxHistory) {
      this.undoStack.shift();
    }
    this.notify();
  }

  public undo(): boolean {
    const cmd = this.undoStack.pop();
    if (!cmd) return false;
    cmd.undo();
    this.redoStack.push(cmd);
    this.notify();
    return true;
  }

  public redo(): boolean {
    const cmd = this.redoStack.pop();
    if (!cmd) return false;
    cmd.execute();
    this.undoStack.push(cmd);
    this.notify();
    return true;
  }

  public canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  public canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  public clear() {
    this.undoStack = [];
    this.redoStack = [];
    this.notify();
  }

  public subscribe(listener: () => void): () => void {
    this.onChangeListeners.push(listener);
    return () => {
      this.onChangeListeners = this.onChangeListeners.filter(l => l !== listener);
    };
  }

  private notify() {
    this.onChangeListeners.forEach(listener => listener());
  }
}

// Helpers for element mutations
export function makeAddElementsCommand(
  elements: MapElement[],
  setElements: React.Dispatch<React.SetStateAction<MapElement[]>>,
  name = '添加元素'
): Command {
  return {
    name,
    execute() {
      const ids = new Set(elements.map(e => e.id));
      setElements(prev => [...prev.filter(e => !ids.has(e.id)), ...elements]);
    },
    undo() {
      const ids = new Set(elements.map(e => e.id));
      setElements(prev => prev.filter(e => !ids.has(e.id)));
    },
  };
}

export function makeDeleteElementsCommand(
  elementsToDelete: MapElement[],
  setElements: React.Dispatch<React.SetStateAction<MapElement[]>>,
  name = '删除元素'
): Command {
  return {
    name,
    execute() {
      const ids = new Set(elementsToDelete.map(e => e.id));
      setElements(prev => prev.filter(e => !ids.has(e.id)));
    },
    undo() {
      const ids = new Set(elementsToDelete.map(e => e.id));
      setElements(prev => [...prev.filter(e => !ids.has(e.id)), ...elementsToDelete]);
    },
  };
}

export function makeUpdateElementsCommand(
  before: MapElement[],
  after: MapElement[],
  setElements: React.Dispatch<React.SetStateAction<MapElement[]>>,
  name = '修改元素'
): Command {
  return {
    name,
    execute() {
      const afterMap = new Map(after.map(e => [e.id, e]));
      setElements(prev => prev.map(e => afterMap.get(e.id) || e));
    },
    undo() {
      const beforeMap = new Map(before.map(e => [e.id, e]));
      setElements(prev => prev.map(e => beforeMap.get(e.id) || e));
    },
  };
}
