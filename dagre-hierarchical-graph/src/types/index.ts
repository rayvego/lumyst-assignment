export interface Node {
    id: string;
    label: string;
    [key: string]: any; // Additional properties can be added as needed
}

export interface Edge {
    source: string;
    target: string;
    [key: string]: any; // Additional properties can be added as needed
}