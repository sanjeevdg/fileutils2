
import React from "react";

import FormRenderer from "./FormRenderer";
import DashboardRenderer from "./DashboardRenderer";
import FigmaRenderer from "./FigmaRenderer";

export default function PageRenderer({
    config,
    pageName = "figma_page",
    context = {},
    handlers = {}
}) {

    //const pageConfig = config?.pages?.[pageName];
    const resolvedPageName = config?.pages?.[pageName]
    ? pageName
    : config?.pages?.dashboard
        ? "dashboard"
        : pageName;

    const pageConfig = config?.pages?.[resolvedPageName];


    console.log("PAGE NAME:", pageName);
    console.log("RESOLVED PAGE NAME:", resolvedPageName);
    console.log("AVAILABLE PAGES:", Object.keys(config?.pages || {}));
    console.log("PAGE CONFIG:", pageConfig);
    console.log("MYPAGGECONTEXT-discount-batches:",context.discountBatches);

    if (!pageConfig) {
        return (
            <div>
                Page "{pageName}" not found
            </div>
        );
    }

    // -----------------------------------------
    // FIGMA PAGE
    // -----------------------------------------

    if (pageConfig.type === "figma_page") {

        return (
            <FigmaRenderer
                figma={pageConfig.figma}
                context={{
                    ...context,
                    config: config
                }}
                handlers={handlers}
            />
        );
    }

    // -----------------------------------------
    // DASHBOARD
    // -----------------------------------------

    if (pageConfig.type === "dashboard") {

        return (
            <DashboardRenderer
                node={pageConfig}
                context={{
                    ...context,
                    config: config
                }}
                handlers={handlers}
            />
        );
    }

    // -----------------------------------------
    // EXISTING YAML UI
    // -----------------------------------------

    return (
        <FormRenderer
            node={pageConfig}
            context={{
                ...context,
                config: config
            }}
            handlers={handlers}
        />
    );
}
