
import React, { useEffect, useState } from "react";

import {
    Paper,
    Typography,
    IconButton,
    Tooltip,
    Box,
    CircularProgress,
    Alert,
    TextField, Menu, MenuItem,
} from "@mui/material";

import {
    DataGrid,
    useGridApiContext,
    Toolbar,
    ToolbarButton,
    FilterPanelTrigger
} from "@mui/x-data-grid";

import * as XLSX from "xlsx";

import FileDownloadIcon from "@mui/icons-material/FileDownload";
import TableViewIcon from "@mui/icons-material/TableView";

import RefreshIcon from "@mui/icons-material/Refresh";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";

import { getAuthHeaders } from "../utils/auth";
import NestedDetailGrid from "./NestedDetailGrid";

import FilterListIcon from "@mui/icons-material/FilterList";

const API_URL =
    import.meta.env.VITE_API_URL ||
    "http://127.0.0.1:8000";




function CustomGridToolbar(props) {

    const {
        searchText,
        setSearchText,
        exportToExcel,
        exportToCSV,
        handleRefresh,
        exportAnchorEl,
        setExportAnchorEl
    } = props;

    const exportMenuOpen = Boolean(exportAnchorEl);

    const handleExportMenuOpen = (event) => {
        setExportAnchorEl(event.currentTarget);
    };

    const handleExportMenuClose = () => {
        setExportAnchorEl(null);
    };

    return (

        <Toolbar
            sx={{
                display: "flex",
                alignItems: "center",
                gap: 1,
                p: 1
            }}
        >

            {/* SEARCH */}

            <TextField
                size="small"
                placeholder="Search records..."
                value={searchText}
                onChange={(e) =>
                    setSearchText(e.target.value)
                }
                sx={{
                    width: 240
                }}
            />


            <Box sx={{ flexGrow: 1 }} />
            {/* FILTER */}

            <Tooltip title="Filter">

                <FilterPanelTrigger
                    render={
                        <ToolbarButton aria-label="Filter records">
                            <FilterListIcon />
                        </ToolbarButton>
                    }
                />

            </Tooltip>

            {/* EXPORT DROPDOWN */}

            <Tooltip title="Export">

                <ToolbarButton
                    onClick={handleExportMenuOpen}
                    aria-label="Export"
                >
                    <FileDownloadIcon />
                </ToolbarButton>

            </Tooltip>

            <Menu
                anchorEl={exportAnchorEl}
                open={exportMenuOpen}
                onClose={handleExportMenuClose}
                anchorOrigin={{
                    vertical: "bottom",
                    horizontal: "right"
                }}
                transformOrigin={{
                    vertical: "top",
                    horizontal: "right"
                }}
            >

                <MenuItem
                    onClick={() => {
                        handleExportMenuClose();
                        exportToExcel();
                    }}
                >
                    <TableViewIcon
                        fontSize="small"
                        sx={{ mr: 1 }}
                    />
                    Export to Excel
                </MenuItem>

                <MenuItem
                    onClick={() => {
                        handleExportMenuClose();
                        exportToCSV();
                    }}
                >
                    <FileDownloadIcon
                        fontSize="small"
                        sx={{ mr: 1 }}
                    />
                    Export to CSV
                </MenuItem>

            </Menu>


            {/* REFRESH */}

            <Tooltip title="Refresh">

                <ToolbarButton
                    onClick={handleRefresh}
                    aria-label="Refresh"
                >
                    <RefreshIcon />
                </ToolbarButton>

            </Tooltip>

        </Toolbar>

    );

}




export default function DataGridRenderer({
    widget,
    context = {},
    handlers = {}
}) {

    const [rows, setRows] = useState([]);
    const [error, setError] = useState("");

    const [refreshKey, setRefreshKey] = useState(0);

    const [expandedRows, setExpandedRows] = useState({});

    const [detailState, setDetailState] = useState({});

    const dataVersion = context?.dataVersion || 0;

    const source = widget?.source || {};

    const entity =
    source.entity ||
    (source.endpoint ? source.endpoint.split("/").pop() : "");

    const customEndpoint = source.endpoint || "";

    const responseField = source.responseField || "";

    const columns = source.columns || [];

   // const limit = source.limit || 10;

    const filter = source.filter || {};

    // --------------------------------------------------
    // DETAIL CONFIGURATION
    // --------------------------------------------------

    const detailConfig = source.detail || {};

    const detailEntity = detailConfig.entity || "";

    const foreignKey = detailConfig.foreignKey || "";

    const parentKey = detailConfig.parentKey || "id";

    const detailColumns = detailConfig.columns || [];

    const detailDataField = detailConfig.dataField || "";

    const detailEnabled = Boolean(
        (detailEntity && foreignKey) ||
        detailDataField
    );


    const [searchText, setSearchText] = useState("");    


    const [exportAnchorEl, setExportAnchorEl] = useState(null);

    const exportMenuOpen = Boolean(exportAnchorEl);

    const handleExportMenuOpen = (event) => {
        setExportAnchorEl(event.currentTarget);
    };

    const handleExportMenuClose = () => {
        setExportAnchorEl(null);
    };








    // --------------------------------------------------
    // FILTER VALUE
    // --------------------------------------------------

    const filterValue =
        filter.valueFrom === "formData.id"
            ? context?.formData?.id
            : filter.valueFrom?.startsWith("formData.")
                ? context?.formData?.[
                    filter.valueFrom.substring(
                        "formData.".length
                    )
                ]
                : undefined;


    // --------------------------------------------------
    // LOAD MASTER RECORDS
    // --------------------------------------------------

    useEffect(() => {

        let cancelled = false;

        const loadData = async () => {

            if (!entity) {
                setRows([]);
                return;
            }

            try {

                setError("");

                let url = customEndpoint
                    ? `${API_URL}${customEndpoint}`
                    : `${API_URL}/api/${entity}`;

                if (filter.field && filter.valueFrom) {

                    if (
                        filterValue === undefined ||
                        filterValue === null ||
                        filterValue === ""
                    ) {
                        setRows([]);
                        return;
                    }

                    const params = new URLSearchParams();

                    params.set(
                        filter.field,
                        String(filterValue)
                    );

                    url += `?${params.toString()}`;
                }

                console.log("DATAGRID FETCH:", url);

                const response = await fetch(url, {
                    headers: {
                        ...getAuthHeaders()
                    }
                });

                if (!response.ok) {
                    throw new Error(
                        `Data Grid request failed: ${response.status}`
                    );
                }

                const result = await response.json();

                const resultRows = responseField
                    ? result?.[responseField]
                    : result;

                if (!cancelled) {

                    const mappedRows = Array.isArray(resultRows)
                        ? resultRows.map((row, index) => ({
                            ...row,
                            _gridId: row.id ?? index
                        }))
                        : [];

                    setRows(mappedRows);
                }

            } catch (err) {

                if (!cancelled) {
                    console.error("Data Grid error:", err);
                    setError(err.message);
                }
            }
        };

        loadData();

        return () => {
            cancelled = true;
        };

    }, [
        entity,
       // limit,
        dataVersion,
        refreshKey,
        filter.field,
        filter.valueFrom,
        filterValue
    ]);


    // --------------------------------------------------
    // TOGGLE ROW EXPANSION
    // --------------------------------------------------

    const toggleRowExpansion = async (row) => {

        const rowId = row._gridId;

        const key = String(rowId);

        const isExpanded = Boolean(expandedRows[key]);

        // Collapse
        if (isExpanded) {

            setExpandedRows(previous => ({
                ...previous,
                [key]: false
            }));

            return;
        }

        // Expand
        setExpandedRows(previous => ({
            ...previous,
            [key]: true
        }));

        // Don't fetch the same details repeatedly
        // Don't load the same details repeatedly
        if (detailState[key]) {
            return;
        }

        if (!detailEnabled) {
            return;
        }

        // --------------------------------------------
        // Embedded detail data (e.g. discount history)
        // --------------------------------------------

        if (detailDataField) {

            const embeddedRows = row[detailDataField];

            setDetailState(previous => ({
                ...previous,
                [key]: {
                    loading: false,
                    rows: Array.isArray(embeddedRows)
                        ? embeddedRows
                        : [],
                    error: ""
                }
            }));

            return;
        }

        const parentValue = row[parentKey];

        if (
            parentValue === undefined ||
            parentValue === null
        ) {

            setDetailState(previous => ({
                ...previous,
                [key]: {
                    loading: false,
                    rows: [],
                    error: `Missing master key: ${parentKey}`
                }
            }));

            return;
        }

        try {

            setDetailState(previous => ({
                ...previous,
                [key]: {
                    loading: true,
                    rows: [],
                    error: ""
                }
            }));

            const params = new URLSearchParams();

            params.set(
                foreignKey,
                String(parentValue)
            );

            const url =
                `${API_URL}/api/${detailEntity}?${params.toString()}`;

            console.log("DETAIL FETCH:", url);

            const response = await fetch(url, {
                headers: {
                    ...getAuthHeaders()
                }
            });

            if (!response.ok) {
                throw new Error(
                    `Detail request failed: ${response.status}`
                );
            }

            const result = await response.json();

            setDetailState(previous => ({
                ...previous,
                [key]: {
                    loading: false,
                    rows: Array.isArray(result) ? result : [],
                    error: ""
                }
            }));

        } catch (err) {

            console.error("Detail grid error:", err);

            setDetailState(previous => ({
                ...previous,
                [key]: {
                    loading: false,
                    rows: [],
                    error: err.message
                }
            }));
        }
    };


    // --------------------------------------------------
    // MASTER COLUMNS
    // --------------------------------------------------

    const visibleColumns =
        columns.length > 0
            ? columns
            : rows.length > 0
                ? Object.keys(rows[0]).map(field => ({
                    field,
                    label: field
                }))
                : [];


/*
                // --------------------------------------------------
                // FETCH ALL DETAIL RECORDS RECURSIVELY
                // --------------------------------------------------

                const fetchAllDetails = async (
                    parentRows,
                    config,
                    parentEntity
                ) => {

                    if (!config?.entity || !config?.foreignKey) {
                        return [];
                    }

                    const allDetails = [];

                    for (const parentRow of parentRows) {

                        const parentValue = parentRow[config.parentKey || "id"];

                        if (
                            parentValue === undefined ||
                            parentValue === null
                        ) {
                            continue;
                        }

                        const params = new URLSearchParams();

                        params.set(
                            config.foreignKey,
                            String(parentValue)
                        );

                        const url =
                            `${API_URL}/api/${config.entity}?${params.toString()}`;

                        const response = await fetch(url, {
                            headers: {
                                ...getAuthHeaders()
                            }
                        });

                        if (!response.ok) {
                            throw new Error(
                                `Failed to fetch ${config.entity}: ${response.status}`
                            );
                        }

                        const result = await response.json();

                        const detailRows = Array.isArray(result)
                            ? result
                            : [];

                        detailRows.forEach(detailRow => {

                            allDetails.push({
                                ...detailRow,
                                _parentId: parentValue
                            });

                        });

                        // Fetch deeper nested details
                        if (
                            config.detail &&
                            detailRows.length > 0
                        ) {

                            const nestedRows = await fetchAllDetails(
                                detailRows,
                                config.detail,
                                config.entity
                            );

                            allDetails.push(...nestedRows);

                        }

                    }

                    return allDetails;

                };
*/


                                    
                               
                const exportToExcel = async () => {

                    try {

                        const workbook = XLSX.utils.book_new();

                        // Collect all entity names from YAML configuration
                        const entities = [];

                        const collectEntities = (detailConfig) => {

                            if (!detailConfig?.entity) return;

                            entities.push({
                                entity: detailConfig.entity,
                                columns: detailConfig.columns || []
                            });

                            if (detailConfig.detail) {
                                collectEntities(detailConfig.detail);
                            }

                        };

                        // Master entity
                        entities.push({
                            entity: entity,
                            columns: visibleColumns
                        });

                        // All child entities
                        collectEntities(detailConfig);

                        // Fetch every record from each table
                        for (const item of entities) {

                            const response = await fetch(
                                `${API_URL}/api/${item.entity}`,
                                {
                                    headers: {
                                        ...getAuthHeaders()
                                    }
                                }
                            );

                            if (!response.ok) {
                                throw new Error(
                                    `Failed to fetch ${item.entity}: ${response.status}`
                                );
                            }

                            const data = await response.json();

                            const columns = item.columns.length
                                ? item.columns
                                : Object.keys(data[0] || {}).filter(
                                    field => !field.startsWith("_")
                                );

                            const exportData = data.map(row => {

                                const record = {};

                                columns.forEach(column => {

                                    const field =
                                        typeof column === "string"
                                            ? column
                                            : column.field;

                                    const label =
                                        typeof column === "string"
                                            ? column
                                            : column.label || field;

                                    const value = row[field];

                                    record[label] =
                                        typeof value === "object" && value !== null
                                            ? JSON.stringify(value)
                                            : value ?? "";

                                });

                                return record;

                            });

                            const worksheet =
                                XLSX.utils.json_to_sheet(exportData);

                            XLSX.utils.book_append_sheet(
                                workbook,
                                worksheet,
                                item.entity.substring(0, 31)
                            );

                        }

                        XLSX.writeFile(
                            workbook,
                            "complete_export.xlsx"
                        );

                    } catch (error) {

                        console.error("Excel export failed:", error);

                        alert("Excel export failed. Check the console.");

                    }

                };




                                
                const exportToCSV = async () => {

                    try {

                        const allRecords = [];

                        const entities = [];

                        // Master table
                        entities.push({
                            entity: entity,
                            columns: columns
                        });

                        // Collect detail and nested entities
                        const collectEntities = (detail) => {

                            if (!detail?.entity) return;

                            entities.push({
                                entity: detail.entity,
                                columns: detail.columns || []
                            });

                            if (detail.detail) {
                                collectEntities(detail.detail);
                            }

                        };

                        collectEntities(detailConfig);

                        // Fetch all records from every table
                        for (const item of entities) {

                            const response = await fetch(
                                `${API_URL}/api/${item.entity}`,
                                {
                                    headers: {
                                        ...getAuthHeaders()
                                    }
                                }
                            );

                            if (!response.ok) {
                                throw new Error(
                                    `Failed to fetch ${item.entity}: ${response.status}`
                                );
                            }

                            const data = await response.json();

                            data.forEach(row => {

                                const record = {
                                    entity: item.entity
                                };

                                const exportColumns = item.columns.length
                                    ? item.columns
                                    : Object.keys(row).filter(
                                        field => !field.startsWith("_")
                                    );

                                exportColumns.forEach(column => {

                                    const field =
                                        typeof column === "string"
                                            ? column
                                            : column.field;

                                    const value = row[field];

                                    record[field] =
                                        typeof value === "object" && value !== null
                                            ? JSON.stringify(value)
                                            : value ?? "";

                                });

                                allRecords.push(record);

                            });

                        }

                        // Build CSV headers from all records
                        const headers = [
                            "entity",
                            ...new Set(
                                allRecords.flatMap(record =>
                                    Object.keys(record).filter(
                                        key => key !== "entity"
                                    )
                                )
                            )
                        ];

                        const escapeCSV = (value) => {

                            const text = String(value ?? "");

                            return `"${text.replace(/"/g, '""')}"`;

                        };

                        const csvContent = [
                            headers.map(escapeCSV).join(","),

                            ...allRecords.map(record =>
                                headers.map(header =>
                                    escapeCSV(record[header])
                                ).join(",")
                            )

                        ].join("\r\n");

                        const blob = new Blob(
                            ["\uFEFF" + csvContent],
                            {
                                type: "text/csv;charset=utf-8;"
                            }
                        );

                        const url = URL.createObjectURL(blob);

                        const link = document.createElement("a");

                        link.href = url;
                        link.download = "complete_export.csv";

                        link.click();

                        URL.revokeObjectURL(url);

                    } catch (error) {

                        console.error("CSV export failed:", error);

                        alert("CSV export failed. Check the console.");

                    }

                };

    // --------------------------------------------------
    // MASTER GRID ROWS
    // --------------------------------------------------

    const gridRows = rows.map((row, index) => ({
        ...row,
        _gridId: row.id ?? index
    }));


    // --------------------------------------------------
    // DETAIL COLUMN CONFIGURATION
    // --------------------------------------------------

    const getDetailColumns = (detailRows) => {

        if (detailColumns.length > 0) {
            return detailColumns;
        }

        if (detailRows.length > 0) {
            return Object.keys(detailRows[0]).map(field => ({
                field,
                label: field
            }));
        }

        return [];
    };



    const filteredRows = rows.filter((row) => {
        if (!searchText.trim()) return true;

        const search = searchText.toLowerCase();

        return visibleColumns.some((column) => {
            const value = row[column.field];

            return String(value ?? "")
                .toLowerCase()
                .includes(search);
        });
    });


    // --------------------------------------------------
    // RENDER EXPANDED CONTENT
    // --------------------------------------------------

    
const renderExpandedContent = (row) => {

    const key = String(row._gridId);

    const state = detailState[key] || {};

    const currentDetailRows = state.rows || [];

    const currentColumns =
        getDetailColumns(currentDetailRows);

    // Give every detail row a stable DataGrid ID
    const detailGridRows = currentDetailRows.map(
        (detailRow, index) => ({
            ...detailRow,
            _gridId: detailRow.id ?? index
        })
    );

    // Build MUI DataGrid columns
    const detailGridColumns = currentColumns.map(column => {

        const field =
            typeof column === "string"
                ? column
                : column.field;

        const label =
            typeof column === "string"
                ? column
                : column.label || field;

        return {
            field,
            headerName: label,
            flex: column.flex || 1,
            minWidth: column.minWidth || 120,

            renderCell: (params) => {

                const value = params.value;

                return typeof value === "boolean"
                    ? value ? "Yes" : "No"
                    : value ?? "";
            }
        };
    });

    return (

        <Box
            sx={{
                width: "100%",
                p: 2,
                boxSizing: "border-box",
                backgroundColor: "action.hover",
                borderTop: 1,
                borderColor: "divider"
            }}
        >

            <Typography
                variant="subtitle2"
                fontWeight={600}
                sx={{ mb: 1.5 }}
            >
                {detailConfig.title || detailEntity}
            </Typography>

            {!detailEnabled ? (

                <Typography color="text.secondary">
                    Configure a detail entity and foreign key
                    in the DataGrid properties.
                </Typography>

            ) : state.loading ? (

                <Box
                    sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 2,
                        py: 2
                    }}
                >
                    <CircularProgress size={22} />

                    <Typography variant="body2">
                        Loading details...
                    </Typography>
                </Box>

            ) : state.error ? (

                <Alert severity="error">
                    {state.error}
                </Alert>

            ) : currentDetailRows.length === 0 ? (

                <Typography color="text.secondary">
                    No detail records available.
                </Typography>

            ) : (

                <Box
                    sx={{
                        width: "100%",
                        backgroundColor: "background.paper"
                    }}
                >

                    <NestedDetailGrid
                        rows={detailGridRows}
                        columns={currentColumns}
                        detailConfig={detailConfig.detail || null}
                    />

                </Box>

            )}

        </Box>
    );
};



    // --------------------------------------------------
    // BUILD GRID COLUMNS
    // --------------------------------------------------

    const gridColumns = [];

    if (detailEnabled) {

        gridColumns.push({

            field: "__expand",

            headerName: "",

            width: 55,

            minWidth: 55,

            maxWidth: 55,

            sortable: false,

            filterable: false,

            disableColumnMenu: true,

            // When expanded, this cell spans the entire row.
            colSpan: (value, row) => {

                return expandedRows[String(row._gridId)]
                    ? visibleColumns.length + 1
                    : 1;

            },

            renderCell: (params) => {

                const row = params.row;

                const isExpanded =
                    Boolean(expandedRows[String(row._gridId)]);

                if (isExpanded) {

                    return (

                        <Box
                            sx={{
                                width: "100%",
                                minWidth: 0,
                                py: 1,
                                boxSizing: "border-box"
                            }}
                        >

                            {/* Recreate master record values */}

                            <Box
                                sx={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 2,
                                    flexWrap: "wrap",
                                    px: 1,
                                    pb: 1
                                }}
                            >

                                <IconButton
                                    size="small"
                                    onClick={(event) => {
                                        event.stopPropagation();
                                        toggleRowExpansion(row);
                                    }}
                                >
                                    <ExpandMoreIcon />
                                </IconButton>

                                {visibleColumns.map((column, index) => {

                                    const field =
                                        typeof column === "string"
                                            ? column
                                            : column.field;

                                    const value = row[field];

                                    return (

                                        <Box
                                            key={field || index}
                                            sx={{
                                                flex: "1 1 120px",
                                                minWidth: 0
                                            }}
                                        >

                                            <Typography
                                                variant="caption"
                                                color="text.secondary"
                                                display="block"
                                            >
                                                {typeof column === "string"
                                                    ? column
                                                    : column.label || field
                                                }
                                            </Typography>

                                            <Typography
                                                variant="body2"
                                                fontWeight={500}
                                            >
                                                {typeof value === "boolean"
                                                    ? value ? "Yes" : "No"
                                                    : value ?? ""
                                                }
                                            </Typography>

                                        </Box>

                                    );

                                })}

                            </Box>


                            {/* Detail content */}

                            {renderExpandedContent(row)}

                        </Box>

                    );
                }

                return (

                    <Tooltip title="Expand details">

                        <IconButton
                            size="small"
                            onClick={(event) => {
                                event.stopPropagation();
                                toggleRowExpansion(row);
                            }}
                        >
                            <ChevronRightIcon />
                        </IconButton>

                    </Tooltip>

                );
            }
        });
    }


    // Normal master columns

    visibleColumns.forEach(column => {

        const field =
            typeof column === "string"
                ? column
                : column.field;

        const label =
            typeof column === "string"
                ? column
                : column.label || column.field;

        gridColumns.push({

            field,

            headerName: label,

            flex: 1,
            
            minWidth: 120

        });

    });


    // --------------------------------------------------
    // ERROR / EMPTY STATES
    // --------------------------------------------------

    if (error) {

        return (
            <Typography color="error">
                {error}
            </Typography>
        );
    }

    if (!entity && !customEndpoint) {

        return (
            <Typography color="text.secondary">
                Select an entity or endpoint for this Data Grid.
            </Typography>
        );
    }

    if (!rows.length) {

        return (
            <Typography color="text.secondary">
                No data available for {entity}.
            </Typography>
        );
    }


    // --------------------------------------------------
    // RENDER
    // --------------------------------------------------

/*
 

    <Box
        sx={{
            display: "flex",
            alignItems: "center",
            gap: 1,
            flexWrap: "wrap"
        }}
    >

      

        <TextField
            size="small"
            placeholder="Search records..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            sx={{
                width: 220
            }}
        />


        

        <Tooltip title="Export">

            <IconButton
                size="small"
                onClick={handleExportMenuOpen}
                color="inherit"
            >
                <FileDownloadIcon />
            </IconButton>

        </Tooltip>

        <Menu
            anchorEl={exportAnchorEl}
            open={exportMenuOpen}
            onClose={handleExportMenuClose}
            anchorOrigin={{
                vertical: "bottom",
                horizontal: "right"
            }}
            transformOrigin={{
                vertical: "top",
                horizontal: "right"
            }}
        >

            <MenuItem
                onClick={() => {
                    handleExportMenuClose();
                    exportToExcel();
                }}
            >
                <TableViewIcon
                    fontSize="small"
                    sx={{ mr: 1 }}
                />
                Export to Excel
            </MenuItem>

            <MenuItem
                onClick={() => {
                    handleExportMenuClose();
                    exportToCSV();
                }}
            >
                <FileDownloadIcon
                    fontSize="small"
                    sx={{ mr: 1 }}
                />
                Export to CSV
            </MenuItem>

        </Menu>


       

        <Tooltip title="Refresh">

            <IconButton
                onClick={() => {

                    setExpandedRows({});
                    setDetailState({});

                    setRefreshKey(
                        previous => previous + 1
                    );

                }}
                size="small"
            >
                <RefreshIcon />
            </IconButton>

        </Tooltip>

    </Box>
    */



    return (

        <Paper
            elevation={2}
            sx={{
                p: 2,
                mt: 3
            }}
        >

           
{/* HEADER + TOOLBAR */}

<Box
    sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        mb: 2,
        gap: 2,
        flexWrap: "wrap"
    }}
>

    {/* TITLE */}

    <Typography variant="h6">
        {widget.title || entity}
    </Typography>


   

</Box>

            <DataGrid

                rows={filteredRows}

                columns={gridColumns}


                slots={{
                    toolbar: CustomGridToolbar
                }}

                showToolbar

                filterMode="client"
                slotProps={{
                    toolbar: {
                        searchText,
                        setSearchText,
                        exportToExcel,
                        exportToCSV,
                        handleRefresh: () => {

                            setExpandedRows({});
                            setDetailState({});

                            setRefreshKey(previous => previous + 1);

                        },
                        exportAnchorEl,
                        setExportAnchorEl
                    }
                }}


                getRowId={(row) => row._gridId}

                autoHeight

                getRowHeight={(params) => {

                    return expandedRows[String(params.id)]
                        ? "auto"
                        : 52;

                }}

                checkboxSelection={
                    source.checkboxSelection || false
                }

                disableRowSelectionOnClick

                onRowClick={(params) => {

                    console.log(
                        "DATAGRID ROW SELECTED:",
                        params.row
                    );

                    if (handlers.selectRecord) {

                        handlers.selectRecord(
                            params.row,
                            source.entity
                        );

                    }

                }}

                pageSizeOptions={[
                    5,
                    10,
                    25,
                    50
                ]}

                initialState={{

                    pagination: {

                        paginationModel: {

                            pageSize: Math.min(
                                source.pageSize || 10,
                                10
                            ),

                            page: 0

                        }

                    }

                }}

                sx={{

                    "& .MuiDataGrid-columnHeader": {
                        fontWeight: 600
                    },

                    "& .MuiDataGrid-cell": {
                        alignItems: "flex-start"
                    },

                    "& .MuiDataGrid-cell[data-field='__expand']": {
                        overflow: "visible",
                        whiteSpace: "normal",
                        lineHeight: "normal"
                    }

                }}

            />

        </Paper>
    );
}
