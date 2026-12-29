/**
 * In this Karma setup Jasmine is told about promise rejections that zone.js has already seen
 * handled, which fails specs for error paths. Wrap those steps in this; expectations still apply.
 */
export async function withHandledRejections(steps: () => Promise<void>) {
  await jasmine.spyOnGlobalErrorsAsync(async () => {
    await steps();
    // the report arrives after the current task
    await new Promise(resolve => setTimeout(resolve, 20));
  });
}
