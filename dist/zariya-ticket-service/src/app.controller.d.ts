export declare class AppController {
    getApiInfo(): {
        name: string;
        version: string;
        description: string;
        endpoints: {
            docs: string;
            health: string;
            tickets: string;
        };
    };
}
