
import React, { useState } from "react";

import {
    Box,
    Paper,
    Typography,
    TextField,
    Button,
    Stack,
    Divider,
    Alert,
    CircularProgress,
    Radio,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Chip
} from "@mui/material";

import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import DownloadIcon from "@mui/icons-material/Download";

const FIGMA_API_URL =
    import.meta.env.VITE_FIGMA_API_URL || "http://localhost:5000";

export default function FigmaImport() {

    const [file, setFile] = useState(null);
    const [searchName, setSearchName] = useState("");

    const [loading, setLoading] = useState(false);
    const [converting, setConverting] = useState(false);

    const [error, setError] = useState("");
    const [inspection, setInspection] = useState(null);

    const [uploadId, setUploadId] = useState("");

    const [selectedNode, setSelectedNode] = useState(null);
    const [pageName, setPageName] = useState("");

    // --------------------------------------------------
    // Helper: Generate YAML page name
    // --------------------------------------------------

    const makePageName = (value) => {

        return value
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]+/g, "_")
            .replace(/^_+|_+$/g, "");
    };

    // --------------------------------------------------
    // Inspect Figma file
    // --------------------------------------------------

    const handleInspect = async () => {

        if (!file) {
            setError("Please select a Figma .fig file.");
            return;
        }

        if (!searchName.trim()) {
            setError("Please enter the Figma page or layer name.");
            return;
        }

        setLoading(true);
        setError("");
        setInspection(null);
        setSelectedNode(null);

        try {

            const formData = new FormData();

            formData.append("file", file);
            formData.append("searchName", searchName);

            const response = await fetch(
                `${FIGMA_API_URL}/figma/inspect`,
                {
                    method: "POST",
                    body: formData
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Figma inspection failed"
                );
            }

            setInspection(result.inspection);
            setUploadId(result.upload_id);

            setPageName(makePageName(searchName));

        } catch (err) {

            setError(err.message);

        } finally {

            setLoading(false);

        }
    };

    // --------------------------------------------------
    // Candidate nodes
    // --------------------------------------------------

    const nodes = inspection
        ? (
            inspection.matches?.length
                ? inspection.matches
                : inspection.candidates || []
        )
        : [];

    // --------------------------------------------------
    // Convert selected node
    // --------------------------------------------------

    const handleConvert = async () => {

        if (!selectedNode) {
            setError("Please select a Figma node.");
            return;
        }

        if (!pageName.trim()) {
            setError("Please enter a YAML page name.");
            return;
        }

        setConverting(true);
        setError("");

        try {

            const response = await fetch(
                `${FIGMA_API_URL}/figma/convert`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        upload_id: uploadId,
                        node_id: selectedNode.id,
                        page_name: pageName.trim()
                    })
                }
            );

            if (!response.ok) {

                let message = "Figma conversion failed";

                try {
                    const result = await response.json();
                    message = result.message || message;
                } catch {
                    // Response was not JSON
                }

                throw new Error(message);
            }

            // Receive ZIP file

            const blob = await response.blob();

            const downloadUrl = window.URL.createObjectURL(blob);

            const link = document.createElement("a");

            link.href = downloadUrl;
            link.download = `${pageName}.zip`;

            document.body.appendChild(link);
            link.click();
            link.remove();

            window.URL.revokeObjectURL(downloadUrl);

        } catch (err) {

            setError(err.message);

        } finally {

            setConverting(false);

        }
    };

    // --------------------------------------------------
    // UI
    // --------------------------------------------------

    return (

        <Box sx={{ p: 3, maxWidth: 1200, mx: "auto" }}>

            <Typography variant="h4" gutterBottom>
                Use Figma Template
            </Typography>

            <Typography color="text.secondary" sx={{ mb: 3 }}>
                Upload a Figma design file and convert a selected
                design into your YAML-based application template.
            </Typography>

            {/* ------------------------------------------ */}
            {/* Upload and inspect */}
            {/* ------------------------------------------ */}

            <Paper sx={{ p: 3 }}>

                <Stack spacing={3}>

                    <Typography variant="h6">
                        1. Upload Figma File
                    </Typography>

                    <Button
                        variant="outlined"
                        component="label"
                        startIcon={<CloudUploadIcon />}
                        sx={{ alignSelf: "flex-start" }}
                    >
                        Choose .fig File

                        <input
                            hidden
                            type="file"
                            accept=".fig"
                            onChange={(e) => {

                                setFile(e.target.files?.[0] || null);
                                setInspection(null);
                                setUploadId("");
                                setSelectedNode(null);
                                setError("");

                            }}
                        />
                    </Button>

                    {file && (
                        <Typography variant="body2">
                            Selected: {file.name} (
                            {(file.size / (1024 * 1024)).toFixed(2)} MB)
                        </Typography>
                    )}

                    <Divider />

                    <Typography variant="h6">
                        2. Find Design Layer
                    </Typography>

                    <TextField
                        fullWidth
                        label="Figma page or layer name"
                        placeholder="e.g. Travel Agency Landing Page UI"
                        value={searchName}
                        onChange={(e) => setSearchName(e.target.value)}
                    />

                    <Button
                        variant="contained"
                        onClick={handleInspect}
                        disabled={loading}
                        sx={{ alignSelf: "flex-start" }}
                    >
                        {loading ? (
                            <>
                                <CircularProgress
                                    size={20}
                                    sx={{ mr: 1 }}
                                    color="inherit"
                                />
                                Inspecting...
                            </>
                        ) : (
                            "Inspect Figma File"
                        )}
                    </Button>

                </Stack>

            </Paper>

            {/* ------------------------------------------ */}
            {/* Inspection results */}
            {/* ------------------------------------------ */}

            {inspection && (

                <Paper sx={{ p: 3, mt: 3 }}>

                    <Typography variant="h6" gutterBottom>
                        3. Select Design Root Node
                    </Typography>

                    <Stack
                        direction="row"
                        spacing={3}
                        flexWrap="wrap"
                        sx={{ mb: 2 }}
                    >
                        <Typography variant="body2">
                            Total nodes: {inspection.document?.totalNodes}
                        </Typography>

                        <Typography variant="body2">
                            Total images: {inspection.document?.totalImages}
                        </Typography>

                        <Typography variant="body2">
                            Candidate nodes: {inspection.candidateCount}
                        </Typography>
                    </Stack>

                    <Alert severity="success" sx={{ mb: 2 }}>
                        Figma file inspected successfully.
                    </Alert>

                    {nodes.length === 0 ? (

                        <Alert severity="warning">
                            No matching nodes or candidate nodes were found.
                            Try a different search name.
                        </Alert>

                    ) : (

                        <>
                            <Typography
                                variant="body2"
                                color="text.secondary"
                                sx={{ mb: 2 }}
                            >
                                {inspection.matches?.length
                                    ? "Matching nodes are shown below."
                                    : "No name matches found. Showing all candidate nodes instead."}
                                {" "}Select the node you want to convert.
                            </Typography>

                            <TableContainer>
                                <Table size="small">

                                    <TableHead>
                                        <TableRow>
                                            <TableCell />
                                            <TableCell>
                                                Name
                                            </TableCell>
                                            <TableCell>
                                                Type
                                            </TableCell>
                                            <TableCell>
                                                Node ID
                                            </TableCell>
                                            <TableCell align="right">
                                                Dimensions
                                            </TableCell>
                                        </TableRow>
                                    </TableHead>

                                    <TableBody>

                                        {nodes.map((node) => (

                                            <TableRow
                                                key={node.id}
                                                hover
                                                selected={
                                                    selectedNode?.id === node.id
                                                }
                                                onClick={() =>
                                                    setSelectedNode(node)
                                                }
                                                sx={{ cursor: "pointer" }}
                                            >

                                                <TableCell>
                                                    <Radio
                                                        checked={
                                                            selectedNode?.id === node.id
                                                        }
                                                        onChange={() =>
                                                            setSelectedNode(node)
                                                        }
                                                    />
                                                </TableCell>

                                                <TableCell>
                                                    <Typography variant="body2">
                                                        {node.name}
                                                    </Typography>
                                                </TableCell>

                                                <TableCell>
                                                    <Chip
                                                        label={node.type}
                                                        size="small"
                                                        variant="outlined"
                                                    />
                                                </TableCell>

                                                <TableCell>
                                                    <Typography
                                                        variant="caption"
                                                        sx={{
                                                            fontFamily: "monospace"
                                                        }}
                                                    >
                                                        {node.id}
                                                    </Typography>
                                                </TableCell>

                                                <TableCell align="right">
                                                    {Math.round(node.width)} ×{" "}
                                                    {Math.round(node.height)}
                                                </TableCell>

                                            </TableRow>

                                        ))}

                                    </TableBody>

                                </Table>
                            </TableContainer>

                        </>

                    )}

                    {/* ---------------------------------- */}
                    {/* Conversion settings */}
                    {/* ---------------------------------- */}

                    {selectedNode && (

                        <Box sx={{ mt: 4 }}>

                            <Divider sx={{ mb: 3 }} />

                            <Typography variant="h6" gutterBottom>
                                4. Conversion Settings
                            </Typography>

                            <Alert severity="info" sx={{ mb: 2 }}>
                                Selected: {selectedNode.name}
                                {" "}({selectedNode.type})
                            </Alert>

                            <TextField
                                fullWidth
                                label="YAML Page Name"
                                value={pageName}
                                onChange={(e) =>
                                    setPageName(e.target.value)
                                }
                                helperText="This will be used as the YAML filename and page identifier."
                                sx={{ mb: 3 }}
                            />

                            <Button
                                variant="contained"
                                color="success"
                                startIcon={
                                    converting
                                        ? null
                                        : <DownloadIcon />
                                }
                                onClick={handleConvert}
                                disabled={converting}
                            >
                                {converting ? (
                                    <>
                                        <CircularProgress
                                            size={20}
                                            sx={{ mr: 1 }}
                                            color="inherit"
                                        />
                                        Converting...
                                    </>
                                ) : (
                                    "Convert to YAML & Download ZIP"
                                )}
                            </Button>

                        </Box>

                    )}

                </Paper>

            )}

            {/* ------------------------------------------ */}
            {/* Errors */}
            {/* ------------------------------------------ */}

            {error && (
                <Alert
                    severity="error"
                    sx={{ mt: 3 }}
                    onClose={() => setError("")}
                >
                    {error}
                </Alert>
            )}

        </Box>
    );
}
