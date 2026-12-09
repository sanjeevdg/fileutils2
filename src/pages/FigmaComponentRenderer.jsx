
import React from "react";
import Box from "@mui/material/Box";
import WidgetRenderer from "./WidgetRenderer";

export default function FigmaComponentRenderer({
    node,
    context = {},
    handlers = {},
    onSelectNode,
    mode = "preview"
}) {
    if (!node || node.type !== "component") {
        return null;
    }

    const widget = {
        ...node,
        type: node.componentType,
        props: node.props || {}
    };

    return (
        <Box
            sx={{
                width: "100%",
                height: "100%",
                minWidth: 0,
                minHeight: 0
            }}
            onClick={(event) => {
                if (mode === "design") {
                    event.stopPropagation();
                    onSelectNode?.(node);
                }
            }}
        >
            <WidgetRenderer
                widget={widget}
                context={context}
                handlers={handlers}
            />
        </Box>
    );
}
