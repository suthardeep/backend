// common/src/utils/swagger.utils.ts

/**
 * Removes auto-generated 'authorization' header parameters from Swagger document
 * to use the global Bearer authorization instead
 */
export function removeAuthorizationHeaders(document: any): void {
  if (!document.paths) {
    return;
  }

  const httpMethods = ['get', 'post', 'put', 'delete', 'patch', 'options', 'head'];

  Object.keys(document.paths).forEach((path: string) => {
    const pathItem = document.paths[path];

    httpMethods.forEach((method: string) => {
      const operation = pathItem[method];

      if (operation && Array.isArray(operation.parameters)) {
        operation.parameters = operation.parameters.filter((param: any) => {
          return !(
            param.in === 'header' &&
            param.name &&
            typeof param.name === 'string' &&
            param.name.toLowerCase() === 'authorization'
          );
        });

        // Remove the parameters array if it's empty
        if (operation.parameters.length === 0) {
          delete operation.parameters;
        }
      }
    });
  });
}