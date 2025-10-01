import * as admin from 'firebase-admin';
export declare class FirebaseConfig {
    private static app;
    static initialize(): admin.app.App;
    static getApp(): admin.app.App;
    static getAuth(): admin.auth.Auth;
    static getFirestore(): admin.firestore.Firestore;
}
