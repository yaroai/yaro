import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { RouterProvider } from "@tanstack/react-router";
import ReactDOM from "react-dom/client";
import { createRouter } from "./router";
import "./styles.css";

const { queryClient, router } = createRouter();

const root = document.getElementById("app");

if (!root) {
	throw new Error("Expected #app root element to exist");
}

ReactDOM.createRoot(root).render(
	<QueryClientProvider client={queryClient}>
		<RouterProvider router={router} />
		{import.meta.env.DEV ? <ReactQueryDevtools initialIsOpen={false} /> : null}
	</QueryClientProvider>,
);
