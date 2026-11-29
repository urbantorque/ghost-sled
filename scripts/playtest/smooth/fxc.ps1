# Round 10, the smooth lane: the D3D compiler (d3dcompiler_47.dll, the one ANGLE loads) timed on a whole pixel shader
# (hlsl-assemble.mjs), with ANGLE's flags: ps_5_0, optimisation level 2 and ANGLE_ENABLE_LOOP_FLATTEN, unless -Flags
# names others (level0..3, skip, avoid, prefer, comma-joined). Prints the wall and CPU milliseconds, the bytecode's size
# and the compiler's errors and warnings.
#   powershell -File scripts/playtest/smooth/fxc.ps1 -File plain.ps.hlsl [-Flags level2] [-Repeat 1]
# (-File takes a wildcard too: each file matched is compiled in turn, in one process.)
param([Parameter(Mandatory = $true)][string]$File, [string]$Flags = 'level2', [int]$Repeat = 1, [int]$Core = 2)
# (Pinned to one core, a P-core on this laptop: on its E-cores the same compile took twice the CPU time.)
$me = [System.Diagnostics.Process]::GetCurrentProcess(); $me.ProcessorAffinity = [IntPtr](1 -shl $Core)
$src = @'
using System;
using System.Diagnostics;
using System.Runtime.InteropServices;
public static class Fxc {
  [StructLayout(LayoutKind.Sequential)]
  struct Macro { public IntPtr Name; public IntPtr Definition; }
  [DllImport("d3dcompiler_47.dll")]
  static extern int D3DCompile(byte[] src, UIntPtr size, IntPtr name, IntPtr defines, IntPtr include, IntPtr entry, IntPtr target, uint flags1, uint flags2, out IntPtr code, out IntPtr errors);
  [DllImport("d3dcompiler_47.dll")]
  static extern int D3DDisassemble(IntPtr src, UIntPtr size, uint flags, IntPtr comments, out IntPtr text);
  delegate IntPtr GetPtr(IntPtr self);
  delegate UIntPtr GetSize(IntPtr self);
  delegate uint Rel(IntPtr self);
  static T Slot<T>(IntPtr obj, int i) { IntPtr vt = Marshal.ReadIntPtr(obj); return Marshal.GetDelegateForFunctionPointer<T>(Marshal.ReadIntPtr(vt, i * IntPtr.Size)); }
  static string Text(IntPtr b) { if (b == IntPtr.Zero) return ""; var p = Slot<GetPtr>(b, 3)(b); var n = Slot<GetSize>(b, 4)(b); return Marshal.PtrToStringAnsi(p, (int)n.ToUInt64()); }
  static long Size(IntPtr b) { return b == IntPtr.Zero ? 0 : (long)Slot<GetSize>(b, 4)(b).ToUInt64(); }
  static void Release(IntPtr b) { if (b != IntPtr.Zero) Slot<Rel>(b, 2)(b); }
  public static string Run(byte[] src, uint flags) {
    IntPtr name = Marshal.StringToHGlobalAnsi("snow"), entry = Marshal.StringToHGlobalAnsi("main"), target = Marshal.StringToHGlobalAnsi("ps_5_0");
    IntPtr mn = Marshal.StringToHGlobalAnsi("ANGLE_ENABLE_LOOP_FLATTEN"), mv = Marshal.StringToHGlobalAnsi("1");
    int ms = Marshal.SizeOf(typeof(Macro));
    IntPtr defs = Marshal.AllocHGlobal(ms * 2);
    Marshal.StructureToPtr(new Macro { Name = mn, Definition = mv }, defs, false);
    Marshal.StructureToPtr(new Macro { Name = IntPtr.Zero, Definition = IntPtr.Zero }, defs + ms, false);
    var proc = Process.GetCurrentProcess();
    double c0 = proc.TotalProcessorTime.TotalMilliseconds;
    var sw = Stopwatch.StartNew();
    IntPtr code, err;
    int hr = D3DCompile(src, new UIntPtr((ulong)src.Length), name, defs, IntPtr.Zero, entry, target, flags, 0, out code, out err);
    sw.Stop(); proc.Refresh();
    double c1 = proc.TotalProcessorTime.TotalMilliseconds;
    string msgs = Text(err);
    long size = Size(code);
    // (Round 10, the smooth2 lane: the instruction slots the compiler reports in its own disassembly, a count that does
    // not move with the machine's load as the times do.)
    string slots = "?";
    if (code != IntPtr.Zero) {
      IntPtr dis;
      if (D3DDisassemble(Slot<GetPtr>(code, 3)(code), Slot<GetSize>(code, 4)(code), 0, IntPtr.Zero, out dis) == 0) {
        var m = System.Text.RegularExpressions.Regex.Match(Text(dis), @"Approximately (\d+) instruction slots");
        if (m.Success) slots = m.Groups[1].Value;
        Release(dis);
      }
    }
    Release(code); Release(err);
    return String.Format("hr=0x{0:X8} wall={1} cpu={2} bytes={3} slots={4}", hr, sw.ElapsedMilliseconds, Math.Round(c1 - c0), size, slots) + Environment.NewLine + msgs;
  }
}
'@
if (-not ('Fxc' -as [type])) { Add-Type -TypeDefinition $src }
$map = @{ level0 = 0x4000; level1 = 0; level2 = 0xC000; level3 = 0x8000; skip = 0x4; avoid = 0x200; prefer = 0x400; strict = 0x2000 }
[uint32]$f = 0
foreach ($k in $Flags.Split(',')) { $f = $f -bor [uint32]$map[$k.Trim()] }
foreach ($one in (Resolve-Path $File)) {
$bytes = [System.IO.File]::ReadAllBytes($one)
for ($i = 0; $i -lt $Repeat; $i++) {
  $r = [Fxc]::Run($bytes, $f)
  $lines = $r -split "`n"
  $warn = ($lines | Select-Object -Skip 1 | Where-Object { $_ -match 'error' } | Select-Object -First 3) -join ' | '
  '{0} flags={1} {2} {3}' -f (Split-Path $one -Leaf), $Flags, $lines[0], $warn
}
}
