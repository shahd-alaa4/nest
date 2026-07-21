import { EventEmitter } from 'node:events';

export const emailEmitter = new EventEmitter()



emailEmitter.on("sendEmail", async (fn) => {
    try {
        await fn()
    } catch (error) {
        console.log(`Fail to send user email ${error}`);

    }
})
