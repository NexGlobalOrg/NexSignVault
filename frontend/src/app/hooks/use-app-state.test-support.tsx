import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import type { ReactNode } from "react";

/**
 * Creates a query provider with isolated cache and retry behavior.
 *
 * @remarks
 * Each test receives a fresh client so no response leaks across cases.
 *
 * @returns A React wrapper supplying the isolated query client.
 *
 */
export function createAppStateTestWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  /**
   * Renders children beneath the isolated query provider.
   *
   * @remarks
   * The wrapper is used only by app-state unit tests.
   *
   * @param props - Child React tree.
   *
   * @param props.children - Test hook or component children.
   *
   * @returns The provider and its child tree.
   *
   */
  /**
   * Provides a fresh query client around app-state test children.
   *
   * @remarks
   * It prevents cached state from leaking between tests.
   *
   * @param props - Child React tree.
   *
   * @param props.children - Test hook or component.
   *
   * @returns The provider and its children.
   *
   */
  /**
   * Wraps test children in the isolated React Query provider.
   *
   * @remarks
   * It creates no shared cache across test cases.
   *
   * @param props - Test children to render.
   *
   * @param props.children - App-state hook test tree.
   *
   * @returns The provider and child tree.
   *
   */
  /**
   * Wraps test children with the isolated query provider.
   *
   * @remarks
   * The provider uses the client created for this test wrapper.
   *
   * @param props - Test child tree.
   *
   * @param props.children - App-state test component.
   *
   * @returns The provider and child tree.
   *
   */
  return function AppStateTestProvider({
    children,
  }: {
    /**
     * App-state test component rendered beneath the provider.
     *
     * @remarks
     * ReactNode permits hooks and component trees.
     *
     */
    readonly children: ReactNode;
  }) {
    return (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
  };
}
